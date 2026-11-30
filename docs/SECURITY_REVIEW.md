# API 보안 검토 — 2026-11-26

대상: NoRuler 0.1.6. 로컬 저장소와 도달 가능한 Git 이력, 프로덕션 빌드, Mock 테스트를 검토했다. 운영 API를 호출하지 않았으며 Cloudflare/Gemini 설정과 운영 로그는 열람·변경하지 않았다. Pages Functions, Turnstile, 서버 Secret, 메모리+KV 제한 구조를 유지했다.

## 발견 사항과 처리

위치는 수정 후 파일의 줄 번호다. 심각도는 운영 키가 유료 프로젝트에 연결될 수 있다는 조건을 포함한다.

| 심각도 | 문제·발생 조건·영향 | 코드 위치 | 처리 |
| --- | --- | --- | --- |
| 높음 | 공개 배포에 always-pass Turnstile 테스트 Secret을 설정하면 임의 토큰 검증과 hostname/action 검사 예외가 적용되어 유료 분석을 소진할 수 있었음 | `server/analyzeCore.ts:552`, `server/analyzeCore.ts:583` | 공개 모드에서 테스트 Secret을 503으로 거부하고 hostname/action 예외 제거. 공개 모드에서 `requireTurnstile=false`로 검증을 끄는 것도 금지 |
| 높음 | KV 미설정·장애 시 메모리만으로 허용하여 인스턴스 재시작·지역 분산 때 일일 누적량을 잃고 호출이 계속됨 | `server/analyzeCore.ts:296`, `server/analyzeCore.ts:312`, `server/analyzeCore.ts:597`, `server/analyzeCore.ts:654` | 공개 요청에 KV·limiter·IP 필수. KV 읽기·쓰기 실패나 잘못된 카운터면 503, Gemini 호출 금지. 동시성 슬롯 해제 유지 |
| 중간 | `.env`, `.env.production` 등이 ignore 대상이 아니어서 실수로 추가·푸시하면 키 유출 가능. 실제 유출은 이번 검사에서 발견되지 않음 | `.gitignore:7` | `.env`, `.env.*`, Cloudflare `.dev.vars*` 제외, `.env.example` 유지 |
| 높음, 잔존 | KV 읽기-수정-쓰기는 원자적이지 않음. 독립 인스턴스가 오래된 같은 카운트를 읽으면 한도 초과 승인·덮어쓰기 가능. 메모리 분당·동시성 제한도 전역 제한이 아님 | `server/analyzeCore.ts:344`, `server/analyzeCore.ts:382`, `server/analyzeCore.ts:399`, `server/analyzeCore.ts:418` | 단일 인스턴스의 동기적 local floor는 이미 구현되어 있어 유지. 분산 문제는 수정되지 않았으며 별도 구조 변경으로 보고 |

추가 방어: `ANALYSIS_DISABLED` 비상 차단을 `functions/api/image-dimensions.ts:53`, `server/analyzeCore.ts:579`에 연결했다. 환경변수는 빈 값/`false`/`0`일 때 허용하고 나머지는 차단한다. 재배포 후 새 요청에 적용되며 이미 시작된 Gemini 요청과 공급자에 직접 전송된 요청은 중단하지 않는다.

## 변경 파일

- `server/analyzeCore.ts`: 공개 검증 강제, KV fail-closed, 비상 차단
- `functions/api/image-dimensions.ts`: 비상 차단 환경변수 연결
- `server/analyzeCore.test.ts`: 보안 회귀 및 분산 한계 재현 테스트
- `.gitignore`, `.env.example`: 환경 파일 보호와 설정 안내
- `README.md`, `docs/DEPLOY_CLOUDFLARE.md`, `docs/SECURITY_REVIEW.md`: 운영 한계·설정·검토 결과
- `package.json`, `package-lock.json`: 버전 0.1.6 동기화, 의존성 변경 없음

## 이미 구현되어 있어 유지한 보호

- 키는 `x-goog-api-key` 서버 헤더로만 전송하며 URL에 넣지 않는다. `/api/analysis-config`는 공개 Site Key만 반환한다. Vite는 키를 서버 미들웨어에서 사용하고 클라이언트 define에는 버전/커밋만 전달한다.
- Origin/Fetch Metadata 검사는 브라우저의 교차 출처 남용을 줄인다. 직접 호출자가 위조할 수 있으므로 인증으로 간주하지 않는다. 실제 보호는 Siteverify와 사용량 제한에 의존한다.
- Siteverify의 성공 여부, hostname, action을 확인하고 서비스 실패·잘못된 JSON·실패 토큰에서 차단한다. 토큰 길이 2048 제한과 8초 검증 타임아웃이 있다.
- 서버가 모델 `gemini-3.5-flash-lite`, systemInstruction, JSON 출력 스키마, 출력 토큰 8192를 고정한다. 클라이언트가 추가한 모델·토큰·프롬프트 필드는 전달하지 않는다. 도구·웹 검색·함수 호출은 제공하지 않는다.
- 각 이미지 8 MiB, 최대 두 이미지, 사양 텍스트 4000자와 스트림 본문 상한, MIME/magic bytes 검사를 적용한다. Gemini 호출에는 25초 응답 대기 제한이 있다. 취소가 공급자 측 과금 취소를 보장하지는 않는다.
- 입력 텍스트를 데이터로 취급하는 시스템 지시와 별도 사용자 입력을 이미 사용한다. `src/imageDimensions.ts:60`, `:84`, `:143`, `:168`의 정규화가 문자열/목록 길이, 치수 범위, 출처, 형상 데이터를 제한한다. 출력 스키마만 믿고 원본 응답을 그대로 반환하지 않는다.
- upstream 응답 본문·예외 메시지를 HTTP 오류에 전달하지 않는다. 분석 경로에 비밀키·요청 내용을 출력하는 로그는 발견되지 않았다.

## 비밀키 검사 결과와 한계

- `git rev-list --objects --all`로 도달 가능한 이력의 blob 219개 검사: Google API key, GitHub token, private-key marker 패턴 및 로컬에 설정된 비밀 값 1개의 일치 후보 0개. 이력에 `.env.example` 외 `.env*`/`.dev.vars*` 경로 없음.
- 현재 `src/`, `server/`, `functions/`, `dist/` 파일 37개 검사: 같은 기준의 후보 0개. 빌드에 `.map` 파일 없음. `.env.example`은 추적을 유지하고 일반 환경 파일은 ignore되는지 확인했다.
- Git commit 메시지도 별도로 패턴/동일 값 검사했다. 삭제된 원격 브랜치, 도달 불가능한 객체, 원격 서비스 로그·캐시·과거 배포 산출물은 검사 범위 밖이다. 패턴 검사는 모든 형태의 비밀정보 부재를 증명하지 않는다. 키 값이나 일치한 원문은 보고서에 남기지 않는다.

## 테스트와 알려진 한계

`npm test`: 37개 통과. `npm run build`: 통과. 번들 크기 경고는 기존과 동일한 성격이며 보안 테스트 실패는 아니다.

회귀 검증: 테스트 Secret/보호 설정 누락/비상 차단에서 네트워크 호출 0회, KV 읽기·쓰기·카운터 손상 실패에서 Gemini 호출 0회 및 슬롯 복구, Siteverify 장애/재사용 거부 응답/잘못된 성공 타입 차단, 클라이언트 비용 파라미터 변조 무시, upstream 오류의 비밀 값 비노출. 기존 Origin·동시성·입력 크기·타임아웃·JSON 검증 테스트 유지.

분산 한계 재현 테스트(`server/analyzeCore.test.ts:804`)는 전역 한도 1인 독립 limiter 두 개와 stale KV에서 둘 다 승인됨을 확인한다. 이는 문제 해결을 주장하는 테스트가 아니라 현재 한계의 증거다. 실제 엣지 분산 부하 테스트는 수행하지 않았다.

- KV는 같은 키에 초당 여러 쓰기 시 실패할 수 있다. 이제 fail-closed이므로 정상 동시 요청도 503이 될 수 있다. 부분 쓰기 실패 때 카운트를 되돌리지 않아 보수적으로 차감한다.
- Turnstile은 일반 재사용을 거부하지만 검증 상태 전파 전에 근접한 요청 여러 개가 성공할 수 있다. 정상 브라우저·다중 IP·새 토큰을 사용하는 남용도 가능하다. 자체 재사용 캐시를 추가해 전역 보장인 것처럼 취급하지 않았다.
- Prompt injection은 분석 품질을 바꿀 수 있다. 이미지 속 지시나 `</spec_text>`로 텍스트 구분을 흉내 낼 수 있으며 프롬프트는 보안 경계가 아니다. 서버 키는 프롬프트에 포함되지 않고 출력은 정규화되며 도구 실행은 없다. 환각·잘못된 치수는 사용자 검토가 필요하다.
- 엄격한 사용량/금액 상한은 현재 코드로 보장되지 않는다. 서버 고정 파라미터는 호출당 비용을 줄일 뿐 실제 금액 상한은 아니다.

## 사용자가 콘솔에서 확인·설정할 사항

1. Cloudflare Production에 실제 `TURNSTILE_SECRET_KEY`, 공개 Site Key와 hostname을 설정하고 `GEMINI_API_KEY`를 Secret으로 유지한다. 비밀 값에 `VITE_` 접두사를 쓰지 않는다.
2. **공개 분석에는 이제 `RATE_LIMIT_KV` 바인딩이 필수다.** 미설정이면 503이므로 업데이트 배포 전에 연결한다. 운영 Origin을 `ALLOWED_ORIGINS`에 고정하고 Preview에 운영 Secret/바인딩을 주지 않는다.
3. `RATE_LIMIT_*`, `MAX_CONCURRENT_REQUESTS`를 용도에 맞게 낮추되 전역 강제 상한으로 해석하지 않는다. 필요하면 WAF 경로 제한을 추가한다. 로그/APM에 인증 헤더·토큰·본문을 수집하지 않는다.
4. Gemini는 앱 전용 프로젝트/키와 필요한 API만 허용하는 제한을 사용한다. AI Studio에서 프로젝트 결제 등급, 모델별 사용 한도를 확인한다. 유료라면 Spend의 Monthly spend cap과 사용량 알림을 설정한다. 프로젝트 지출 제한은 실험적이며 약 10분 지연으로 초과 비용이 생길 수 있다. 예산 알림 자체는 강제 차단이 아니다.
5. 비상 시 `ANALYSIS_DISABLED=true` 설정 후 재배포한다. 공급자 직접 사용까지 막으려면 Gemini 키를 비활성화/삭제한다. 유출 정황이 있는 키는 교체한다. 이번 검사만으로 일괄 키 교체나 이력 재작성이 필요하다고 판단하지 않았다.
6. 정확한 전역 일일 한도가 필요하면 **단일하게 라우팅되는 Durable Object와 트랜잭션 저장소**에서 전체/IP별 승인 카운트를 함께 갱신하는 변경을 별도 진행한다. 엄격한 토큰 재사용 방지가 필요하면 같은 원자적 경로에서 nonce도 소모한다. 새로운 Worker/바인딩과 배포 설정이 필요하므로 이번에는 적용하지 않았다.

## 공식 근거

- [Cloudflare KV 동시 쓰기와 동일 키 쓰기 제한](https://developers.cloudflare.com/kv/api/write-key-value-pairs/)
- [Turnstile 테스트 키](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)
- [Siteverify 및 재사용 판정의 전파 지연](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [Durable Objects의 트랜잭션·강한 일관성 저장소](https://developers.cloudflare.com/durable-objects/best-practices/access-durable-objects-storage/)
- [Gemini 프로젝트 지출 제한과 지연](https://ai.google.dev/gemini-api/docs/billing#project-spend-caps)
