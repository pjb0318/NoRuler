# NoRuler

> I don't want to find a ruler.

상품 사진·도면·사양표에서 치수와 형태를 확인하고, 익숙한 물건과 1:1 공통 축척의 3D 공간에서 크기를 비교하는 웹 도구입니다. 사진에서 만든 3D 초안과 직접 입력한 크기 상자를 한 공간에 놓고 옮기거나 얹고 돌려 보며 실제 크기감을 가늠할 수 있습니다.

[**브라우저에서 바로 체험하기**](https://noruler-aaf.pages.dev) · [주요 기능](#주요-기능과-시연-화면) · [로컬 실행](#체험-및-로컬-실행)

**MIT · v0.1.9 · Node.js ≥ 22.18 · React 19 + TypeScript + Three.js**

공개 데모에서는 설치나 API 키 입력 없이 **내장 책상 예시 도면·치수 직접 입력·실제 이미지 분석**을 모두 바로 사용할 수 있습니다. 이미지 분석에는 요청 횟수 제한이 적용되며, 한도에 도달해도 내장 예시와 직접 입력 기능은 계속 사용할 수 있습니다.

![예시 도면에서 3D 초안을 확인하고 비교 공간에 배치·시점 전환·다크 모드까지 살펴보는 시연](docs/images/demo.gif)

## 목차

- [왜 만들었나요?](#왜-만들었나요)
- [주요 기능과 시연 화면](#주요-기능과-시연-화면)
- [핵심 설계 및 구현 포인트](#핵심-설계-및-구현-포인트)
- [구현 구조](#구현-구조)
- [체험 및 로컬 실행](#체험-및-로컬-실행)
- [빌드와 테스트](#빌드와-테스트)
- [설계 범위와 한계](#설계-범위와-한계)
- [출처와 크레딧](#출처와-크레딧)
- [라이선스](#라이선스)

## 왜 만들었나요?

온라인 쇼핑에서 `50 × 20 × 8.2 cm`라는 숫자만 보고 모니터 받침대나 가구가 실제로 얼마나 큰지 감을 잡기는 어렵습니다. 상세 페이지에는 상품 사진, 치수선, 사양표가 뒤섞여 있고 같은 상품에도 크기 옵션이 여러 개 있습니다. NoRuler는 치수의 출처를 직접 대조해 확인하고, 그 크기를 500mL 물병·스마트폰·27인치 모니터 같은 익숙한 물건 옆에 놓아 비교할 수 있게 만든 도구입니다.

| 확인할 일 | NoRuler에서 |
| --- | --- |
| 제품 전체 치수 찾기 | 상품·옵션별 치수 후보와 출처를 축별로 확인 |
| 표기된 값이 다르거나 가로·깊이·높이 구분이 빠져 있을 때 | 근거를 대조해 값을 고르고 가로·깊이·높이에 배정 |
| 크기와 형태 가늠하기 | 1:1 공통 축척의 3D 공간에서 제품과 프리셋을 함께 배치 |
| 다음에 다시 비교하기 | 모델 기록·내 프리셋과 배치를 브라우저에 저장 |

## 주요 기능과 시연 화면

왼쪽 탭에서 치수를 검토하거나 프리셋을 고르고, 오른쪽 3D 비교 공간에서 실제 비율로 배치합니다. **사이드바 접기**를 누르면 비교 공간을 더 넓게 볼 수 있습니다.

| 탭 | 할 수 있는 일 |
| --- | --- |
| 제품 추가 | 사진·도면 분석, 예시 도면 체험, 치수 직접 입력, 선택한 물건의 치수 수정 |
| 프리셋 | A4 용지·500mL 물병·스마트폰·노트북·키보드·27인치 모니터 추가 |
| 놓인 물건 | 물건 선택·복제·제거, 치수 수정, 실행 취소·다시 실행, 예시 초기화 |
| 내 모델 | 모델 기록 다시 꺼내기, 이름 수정, 내 프리셋 등록·삭제 |

![예시 책상 도면과 3D 초안을 검토하면서 500mL 물병·스마트폰과 크기를 비교하는 화면](docs/images/hero.png)

### 사진과 도면에서 만드는 3D 초안

책상 전용 구조와 세 가지 범용 파라메트릭 생성 방식을 지원합니다. Gemini가 사진의 형태 단서를 반환하면 NoRuler가 스키마와 비율 범위를 검증한 뒤 Three.js 도형을 생성합니다.

| 생성 방식 | 표현하는 형태 |
| --- | --- |
| 책상 전용 | 둥근 사각 상판, 사각 다리 4개, 양옆 하부 연결대, 뒤쪽 X자 보강대가 있는 구조 |
| 부품 조합 | 상자·원기둥 부품으로 표현할 수 있는 받침대·선반·프레임 |
| 회전체 | 단면 윤곽을 회전시켜 표현하는 병·컵·화분 등의 외형 |
| 윤곽 돌출 | 정면·측면·윗면의 다각형 윤곽에 두께를 준 받침·브래킷 등의 형태 |

![모니터 받침대를 부품 조합으로 만든 3D 초안과 비교 공간](docs/images/parametric.png)

*자체 제작한 시연 도면과 예시 분석 데이터(Mock 응답)로 재현한 모니터 받침대 초안 화면입니다.*

형태가 인식되면 모든 치수가 입력되지 않아도 미리보기를 먼저 보여줍니다. 누락된 축에는 **미리보기용 비율**을 사용하며, 비교 공간에 추가하려면 세 축의 유효한 치수가 모두 확정되어야 합니다.

<img src="docs/images/desk.png" alt="책상 원본 이미지와 회전 가능한 3D 초안" width="400" />

초안은 사진에 근거한 경량 근사 형태이며 세부 두께나 가려진 뒷면은 추정값입니다. 지원하지 않는 복잡한 형태이거나 추가 각도가 필요한 경우에도 상태 패널에서 안내를 제공하고, 확정 치수 기반 외곽 상자로 비교를 이어갈 수 있습니다.

### 치수 출처 대조와 충돌 검토

치수선, 사진 안의 사양표, 별도 사양 이미지·텍스트의 근거를 구분해 보여줍니다. 서로 다른 표기가 충돌하면 출처를 보고 값을 선택하고, 축 표기가 없는 숫자는 가로·깊이·높이에 직접 배정할 수 있습니다. 포장·부분 치수는 제품 전체 치수에서 제외하며, 책상 아래 여유 높이 같은 보조 치수는 별도로 표시합니다.

<img src="docs/images/review.png" alt="치수선의 500 mm와 사양표의 510 mm를 대조하고 값을 선택하는 패널" width="400" />

*치수선(`500 mm`)과 사양표(`510 mm`) 충돌 시 근거를 보고 선택하는 검토 패널 화면입니다.*

### 1:1 공통 축척 3D 비교와 배치 조작

![1200 mm 책상 상판 위에 27인치 모니터와 키보드를 1:1 공통 축척으로 올려 비교한 3D 공간](docs/images/scene.png)

- **지지면 자동 적재와 스냅**: 떠 있는 물건은 **바닥에 놓기** 버튼이나 상단 상태 안내를 눌러 내려놓을 수 있으며, 바로 아래에 책상 같은 지지면이 있으면 수평 위치를 유지한 채 윗면에 얹힙니다. 자동 붙이기를 켜면 가까운 면 접촉과 수평 모서리·중심 정렬을 안내선과 상태 색상으로 표시합니다.
- **시점과 직관적 이동·회전**: 3D·정면·뒤·왼쪽·오른쪽·위에서 6개 시점 전환과 전체/선택 맞춤을 지원합니다. 물건을 선택해 본체를 드래그하면 바닥과 평행하게 이동하고, Y축 화살표·회전 고리 또는 직접 입력으로 높이와 각도(15° 스냅, ±90°)를 정밀하게 조절합니다.
- **그룹 조작과 실행 취소**: **그룹 묶기**를 켜면 여러 물건의 간격을 유지한 채 함께 이동·회전·내려놓기를 할 수 있고 한 번에 실행 취소됩니다. `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl/Cmd+Y`와 드래그 중 `Escape` 복귀를 지원합니다.
- **3D 라벨 겹침 방지 및 패널 크기 조절**: 화면 투영 좌표와 우선순위를 계산해 겹치는 물건 이름·치수 라벨을 자동으로 분산 배치합니다. PC에서는 사이드바와 하단 조작 영역 경계를 드래그하거나 키보드로 크기를 조절할 수 있습니다.

제품마다 색상과 외곽선을 달리해 여러 모델을 구분합니다. 물체 간 비율은 실제 치수에 맞추며, **화면에 보이는 크기가 실물 크기라는 뜻은 아닙니다.**

### 다크 테마, 브라우저 저장, 모바일 대응

Catppuccin Latte 라이트 테마와 Mocha 다크 테마를 지원합니다. 초기 테마는 시스템 설정을 따르고, 전환한 설정은 브라우저에 저장되며 3D 조명·격자·조작 기즈모 색상도 함께 바뀝니다.

![Catppuccin Mocha 다크 테마에서 놓인 물건 목록과 3D 조작 패널을 표시한 작업 화면](docs/images/dark.png)

최근 추가한 모델은 **모델 기록**에 자동 저장되고, 자주 비교하는 모델은 **내 프리셋**에 즐겨찾기처럼 등록해 다시 꺼내 쓸 수 있습니다. 배치 위치·회전, 카메라, 치수 단위와 테마 설정도 브라우저(`localStorage`)에 자동 저장되며, 사진에서 만든 3D 초안은 복제·치수 수정·새로고침 이후에도 그대로 유지됩니다.

<img src="docs/images/library.png" alt="책상 모델을 기록과 내 프리셋에서 다시 꺼낼 수 있는 패널" width="440" />

모바일에서는 3D 공간 위로 하단 도구 패널이 올라오는 바텀 시트 방식을 사용합니다. 손잡이·제목 영역을 위아래로 드래그하거나 확장 버튼으로 패널 크기를 조절할 수 있고, 컴팩트한 라벨 규격과 자동 분산 배치로 좁은 화면에서도 3D 물체가 가려지지 않습니다.

<img src="docs/images/mobile.png" alt="390 × 844 크기의 모바일 화면: 3D 공간과 하단 탭, 크기를 조절할 수 있는 도구 패널" width="390" />

상단의 **정보** 버튼에서 프로젝트 소개, 데이터 이용 안내, GitHub 저장소·문제 제보·MIT 라이선스 링크를 확인할 수 있습니다.

#### 데이터 이용 안내

배치·모델·설정은 사용하는 브라우저에만 저장되며 서버 계정 동기화는 없습니다. 이미지 분석을 요청할 때는 선택한 이미지와 입력한 사양 텍스트가 분석 서버를 거쳐 Google Gemini로 전송됩니다. 공개 데모의 보안 확인과 요청 제한에는 Cloudflare와 IP 주소가 사용되므로 개인정보가 담긴 이미지나 텍스트는 입력하지 마세요.

## 핵심 설계 및 구현 포인트

1. **AI 분석 결과를 그대로 렌더링하지 않고 출처 대조·구조 검증을 거치는 3D 생성 파이프라인**
   * LLM의 응답을 그대로 믿고 렌더링하지 않고, [src/imageDimensions.ts](src/imageDimensions.ts)에서 치수 범위·출처·형상 스키마를 정규화하고 충돌 값을 사용자가 직접 대조·확정하도록 설계했습니다.
   * [src/deskModel.ts](src/deskModel.ts)와 [src/parametricModel.ts](src/parametricModel.ts)에서 외곽 치수(`width × depth × height`)와 바닥 접지(`y = 0`) 정합성이 보장되는 4종 3D 빌더를 구현하고, 미지원 형태는 외곽 상자로 안전하게 대체합니다.
2. **Three.js 위에서 직접 구현한 3D 배치 물리·라벨 레이아웃 UX**
   * [src/placement.ts](src/placement.ts)와 [src/scene.ts](src/scene.ts)에서 AABB 충돌 검사, 면 접촉 스냅, 다른 물체 윗면 자동 얹기, 물체 간 상대 위치를 유지한 그룹 이동·회전, 겹침 발생 시 직전 위치 복원을 구현했습니다.
   * [src/labelLayout.ts](src/labelLayout.ts)에서 화면 투영 좌표와 우선순위 기반으로 `CSS2DObject` 라벨 충돌을 해소해 데스크톱과 모바일 모두에서 시인성을 확보했습니다.
3. **로컬·웹 공통 분석 구조와 기본 안정성**
   * 로컬 개발 서버(Vite)와 배포 환경(Cloudflare Pages Functions)이 동일한 분석 코어([server/analyzeCore.ts](server/analyzeCore.ts))를 공유해 환경 차이를 없앴으며, API 키 서버 격리·요청 제한과 자동화 테스트로 기본 동작을 검증합니다.

## 구현 구조

| 역할 | 기술 |
| --- | --- |
| 사용자 인터페이스 | React 19, TypeScript, Lucide 아이콘 |
| 3D 렌더링·조작 | Three.js, OrbitControls, TransformControls, CSS2DRenderer |
| 이미지·텍스트 분석 | Google Gemini API (`gemini-3.5-flash-lite`), 공통 분석 코어 |
| 분석 API·실행 환경 | 로컬 Vite 미들웨어, Cloudflare Pages Functions |
| 개발 서버·빌드 | Vite |
| 브라우저 저장 | localStorage |
| 검증 | Node.js 테스트 러너, Playwright |

```mermaid
flowchart TD
    sources["상품 사진 · 사양 이미지 · 텍스트"] --> gemini["Gemini 분석"]
    gemini --> validation["치수 출처 · 상품/옵션 · 형태 구조 검증"]
    validation --> review["원본 대조 · 치수 선택/수정"]
    example["내장 책상 예시"] --> review
    validation --> draft["책상 / 부품 조합 / 회전체 / 윤곽 돌출 초안"]
    draft --> preview["미리보기 · 방향 확인"]
    preview --> review
    direct["치수 직접 입력"] --> dimensions["확정 치수 mm"]
    review --> dimensions
    dimensions --> scene["공통 축척의 3D 공간에 모델 또는 상자 배치"]
    scene --> storage["모델 · 배치 · 카메라 · 설정 저장"]
    storage -->|"새로고침 시 복원"| scene
```

### 치수와 축척

내부 치수 단위는 **mm**이며 **1 world unit = 100 mm** 축척을 공통으로 적용합니다. Three.js의 X·Y·Z는 각각 가로·높이·깊이에 대응하고, 격자 한 칸은 **10 cm**입니다. 원근 왜곡 없이 크기를 비교하기 위해 직교 카메라를 사용합니다.

각 축의 입력 범위는 `0.1–10,000 mm` (`0.01–1,000 cm`)입니다. 충돌·접촉은 **물체 전체 외곽 상자**를 기준으로 계산합니다.

| 기본 프리셋 | 가로 × 깊이 × 높이 (mm) | 기준 |
| --- | --- | --- |
| A4 용지 | 210 × 297 × 0.1 | 바닥에 놓인 A4, 두께는 가정값 |
| 500mL 물병 | 65 × 65 × 210 | 일반적인 원형 물병 |
| 스마트폰 | 72 × 8 × 147 | 세워 놓은 6.1형 예시 |
| 노트북 | 304 × 215 × 16 | 덮개를 닫은 13형 예시 |
| 키보드 | 360 × 140 × 30 | 텐키리스 예시 |
| 27인치 모니터 | 615 × 200 × 455 | 스탠드를 포함한 예시 외형 |

프리셋은 대표 치수이며 실제 제품에 따라 크기가 다를 수 있습니다.

### 주요 파일

| 역할 | 파일 |
| --- | --- |
| 작업 화면·입력·테마 상태 관리 | [src/App.tsx](src/App.tsx), [src/styles.css](src/styles.css) |
| Gemini 분석 코어·로컬/배포 API 진입점 | [server/analyzeCore.ts](server/analyzeCore.ts), [server/imageDimensions.ts](server/imageDimensions.ts), [functions/api/image-dimensions.ts](functions/api/image-dimensions.ts) |
| 치수 후보 정규화·출처 대조·검토 UI | [src/imageDimensions.ts](src/imageDimensions.ts), [src/ImageInput.tsx](src/ImageInput.tsx), [src/MeasurementReview.tsx](src/MeasurementReview.tsx) |
| 책상·범용 파라메트릭 3D 모델 생성 | [src/deskModel.ts](src/deskModel.ts), [src/parametricModel.ts](src/parametricModel.ts), [src/DeskPreview.tsx](src/DeskPreview.tsx) |
| 3D 비교 공간·배치 판정·라벨 겹침 해소 | [src/scene.ts](src/scene.ts), [src/SceneViewer.tsx](src/SceneViewer.tsx), [src/placement.ts](src/placement.ts), [src/labelLayout.ts](src/labelLayout.ts) |
| 단위·검증·모델 기록·브라우저 저장 | [src/domain.ts](src/domain.ts), [src/workspace.ts](src/workspace.ts), [src/storage.ts](src/storage.ts), [src/ModelLibrary.tsx](src/ModelLibrary.tsx) |

## 체험 및 로컬 실행

### 브라우저에서 바로 체험

설치 없이 사용하려면 [**공개 데모**](https://noruler-aaf.pages.dev)를 엽니다.

1. **제품 추가 → 사진·도면으로 가져오기 → 예시 도면 써보기**를 눌러 내장 `800 / 1000 / 1200 mm` 책상 도면과 3D 초안을 확인합니다.
2. **책상을 비교 공간에 추가**를 누른 뒤, **프리셋** 탭에서 500mL 물병·모니터·키보드를 추가해 책상 위나 옆에 놓아 크기를 비교합니다.
3. 특정 치수만 빠르게 확인하려면 **제품 추가 → 치수 직접 입력**에서 가로·깊이·높이(`mm` / `cm`)를 입력해 3D 상자를 추가합니다.
4. 실제 상품 사진·사양표(PNG·JPG·WebP, 최대 8 MB, 끌어다 놓기·`Ctrl/Cmd+V` 붙여넣기 지원)를 올려 Gemini 분석과 출처 대조 흐름을 직접 확인할 수 있습니다.

### 로컬 실행

**준비물:** Node.js 22.18 이상, WebGL 2 지원 브라우저. 로컬에서 실제 상품 이미지를 분석하려면 Gemini API 키가 필요합니다.

Windows에서는 PowerShell 또는 명령 프롬프트, macOS·Linux에서는 터미널을 열고 프로젝트 폴더에서 아래 명령을 실행한 뒤 `http://127.0.0.1:5173`을 엽니다.

```sh
npm install
npm run dev
```

API 키 없이도 내장 예시 도면과 치수 직접 입력을 사용할 수 있습니다. 로컬에서 이미지 분석까지 실행하려면 루트에 `.env.local`([.env.example](.env.example) 참고)을 만들고 서버 전용 키를 넣은 뒤 개발 서버를 재시작하세요. (`VITE_` 접두사 변수에 넣으면 안 됩니다.)

```dotenv
GEMINI_API_KEY=발급받은_키
```

이미지 분석은 `npm run dev`, `npm run preview` 또는 공개 데모 서버 환경에서 동작하며, 빌드 산출물(`dist/`)만 정적으로 호스팅할 경우에는 내장 예시와 치수 직접 입력 기능만 제공됩니다.

## 빌드와 테스트

```sh
npm run build
npm test
npx playwright install chromium --only-shell
npm run test:e2e
```

- `npm run build`: TypeScript 타입 검사와 Vite 프로덕션 빌드를 실행합니다 (`npm run preview`로 결과 확인).
- `npm test`: 단위 변환, 3D 모델 외곽 치수, 라벨 겹침 해소, 배치·저장([src/domain.test.ts](src/domain.test.ts))과 분석 API 검증([server/analyzeCore.test.ts](server/analyzeCore.test.ts))을 실행합니다.
- `npm run test:e2e`: 3D 초안 생성, 배치·적재, 그룹 조작, 모바일 화면 등 Playwright E2E 테스트([tests/comparison.spec.ts](tests/comparison.spec.ts), [tests/turnstile.spec.ts](tests/turnstile.spec.ts), [tests/workspace-tools.spec.ts](tests/workspace-tools.spec.ts))를 실행합니다. (고정된 시연 응답으로 UI·배치 동작을 검증합니다.)

## 설계 범위와 한계

### 의도된 경량 설계 (왜 전체 3D 메쉬·질감 렌더링을 하지 않았는가)

NoRuler는 사진에서 고폴리곤 3D 메쉬나 사실적인 재질(PBR 텍스처)을 복원하는 뷰어가 아니라, **브라우저에서 가볍고 빠르게 제품 크기를 비교하는 도구**로 설계했습니다.

- 무거운 범용 Image-to-3D 메쉬 생성과 고해상도 텍스처 처리는 응답 지연과 클라이언트 렌더링 부담을 크게 늘리고, 치수가 부정확한 형태가 나올 위험도 높습니다.
- 따라서 NoRuler는 지원 가능한 4종 파라메트릭 구조(책상 전용·부품 조합·회전체·윤곽 돌출)에 맞는 형태만 **외곽 치수가 정확히 일치하는 경량 3D 초안**으로 생성하고, 복잡하거나 비정형인 상품은 의도적으로 **확정 치수 기반의 외곽 상자**로 비교하도록 설계했습니다.

### 현재 지원 범위와 동작 경계

- **형태 지원 범위**: 직선형·부품 조합형·회전체·단면 돌출형 가구 및 소품은 파라메트릭 초안 생성을 지원하며, 가림이 심하거나 유기적인 비정형 물체(의류·쿠션·가방 등)는 치수 기반 외곽 상자로 대체됩니다.
- **충돌 판정 방식**: 실시간 배치는 물체 전체 외곽 상자(AABB `Box3`) 기준으로 충돌을 판정하므로, 책상 아래 빈 공간이나 선반 내부에 다른 물체를 밀어 넣는 배치는 현재 지원 범위 밖입니다.
- **치수 추출 전제**: 단일 사진의 픽셀만으로 실측 크기를 추정하지 않고, 이미지·도면·사양표에 표기된 치수나 사용자가 입력한 치수를 근거로 삼아 1:1 축척에 반영합니다.

### 향후 확장 계획

- **부품 단위 충돌 판정**: 외곽 상자 충돌 검사를 개별 부품 단위로 세분화해 책상 하부 공간·선반 내부 배치까지 지원
- **비정형 상품용 경량 Image-to-3D 검토**: 브라우저 부하와 응답 속도를 해치지 않는 경량 오픈소스 Image-to-3D 모델 도입 검토
- **실기기 조작성 개선**: 다양한 실기기(모바일 터치·저사양 GPU) 환경의 조작감 개선

## 출처와 크레딧

| 구성 요소 | 라이선스 또는 사용 조건 | 출처 |
| --- | --- | --- |
| `react`, `react-dom` | MIT | [React](https://github.com/facebook/react) |
| `vite`, `@vitejs/plugin-react` | MIT | [Vite](https://github.com/vitejs/vite), [Vite React 플러그인](https://github.com/vitejs/vite-plugin-react) |
| `typescript` | Apache-2.0 | [TypeScript](https://github.com/microsoft/TypeScript) |
| `three`와 애드온 | MIT | [Three.js](https://github.com/mrdoob/three.js) |
| `lucide-react` | ISC (Feather에서 이어받은 부분은 MIT) | [Lucide](https://github.com/lucide-icons/lucide) |
| `@playwright/test` | Apache-2.0 | [Playwright](https://github.com/microsoft/playwright) |
| `@types/node`, `@types/react`, `@types/react-dom`, `@types/three` | MIT | [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped) |
| Cloudflare Pages·Functions·Turnstile·KV | 외부 서비스 이용약관 적용 | [Cloudflare](https://www.cloudflare.com/) |
| Google Gemini API | 외부 서비스 이용약관 적용 | [Gemini API 이용약관](https://ai.google.dev/gemini-api/terms) |
| IBM Plex Sans KR, IBM Plex Mono | SIL Open Font License 1.1 | [IBM Plex](https://github.com/IBM/plex) |
| Catppuccin Latte·Mocha 색상 팔레트 | MIT | [Catppuccin](https://github.com/catppuccin/catppuccin) |

- 내장 [예시 도면](public/measurement-example.png)과 [캡처용 입력 이미지](scripts/fixtures/)는 시연용으로 직접 제작했습니다. README의 시연 스크린샷과 데모 GIF는 예시 분석 데이터(Mock 응답)로 재현한 화면입니다.
- 폰트는 Google Fonts에서 불러옵니다.
- **작성자**: 박준범 ([pjb0318](https://github.com/pjb0318))
- 구현과 문서 작성에 OpenAI ChatGPT와 Google Gemini의 도움을 받았습니다.

## 라이선스

This project is licensed under the MIT License — see [LICENSE](LICENSE).
