export type LabelBox = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  priority: number;
  prefer: 'up' | 'down' | 'left' | 'right';
};

export type LabelBounds = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

type Rect = { left: number; top: number; right: number; bottom: number };

function rectOf(cx: number, cy: number, width: number, height: number): Rect {
  return {
    left: cx - width / 2,
    top: cy - height / 2,
    right: cx + width / 2,
    bottom: cy + height / 2,
  };
}

function overlapArea(a: Rect, b: Rect, gap: number): number {
  const ox = Math.min(a.right, b.right) + gap - Math.max(a.left, b.left);
  if (ox <= 0) return 0;
  const oy = Math.min(a.bottom, b.bottom) + gap - Math.max(a.top, b.top);
  if (oy <= 0) return 0;
  return ox * oy;
}

function clampCenter(cx: number, cy: number, width: number, height: number, bounds: LabelBounds): { cx: number; cy: number } {
  const minX = bounds.left + width / 2;
  const maxX = bounds.right - width / 2;
  const minY = bounds.top + height / 2;
  const maxY = bounds.bottom - height / 2;
  return {
    cx: minX <= maxX ? Math.min(maxX, Math.max(minX, cx)) : (bounds.left + bounds.right) / 2,
    cy: minY <= maxY ? Math.min(maxY, Math.max(minY, cy)) : (bounds.top + bounds.bottom) / 2,
  };
}

function isPreferredDirection(dx: number, dy: number, prefer: LabelBox['prefer']): boolean {
  if (prefer === 'up') return dy < 0 && Math.abs(dy) >= Math.abs(dx) * 0.5;
  if (prefer === 'down') return dy > 0 && Math.abs(dy) >= Math.abs(dx) * 0.5;
  if (prefer === 'left') return dx < 0 && Math.abs(dx) >= Math.abs(dy) * 0.5;
  return dx > 0 && Math.abs(dx) >= Math.abs(dy) * 0.5;
}

/**
 * Resolves screen-space pixel offsets for projected 3D labels so higher-priority
 * labels stay near their anchors while colliding labels fan out within bounds.
 */
export function resolveLabelOffsets(
  items: readonly LabelBox[],
  bounds: LabelBounds,
  gap = 6,
): Map<string, { dx: number; dy: number }> {
  const offsets = new Map<string, { dx: number; dy: number }>();
  if (!items.length) return offsets;

  const sorted = [...items].sort((a, b) =>
    a.priority - b.priority || a.y - b.y || a.x - b.x || a.id.localeCompare(b.id),
  );
  const placed: Rect[] = [];

  for (const item of sorted) {
    const anchor = clampCenter(item.x, item.y, item.width, item.height, bounds);
    const anchorRect = rectOf(anchor.cx, anchor.cy, item.width, item.height);
    const anchorOverlap = placed.reduce((sum, rect) => sum + overlapArea(anchorRect, rect, gap), 0);

    if (anchorOverlap === 0) {
      offsets.set(item.id, { dx: anchor.cx - item.x, dy: anchor.cy - item.y });
      placed.push(anchorRect);
      continue;
    }

    const candidates: { cx: number; cy: number }[] = [anchor];
    const seen = new Set<string>([`${Math.round(anchor.cx)},${Math.round(anchor.cy)}`]);
    const pushCandidate = (rawX: number, rawY: number) => {
      const clamped = clampCenter(rawX, rawY, item.width, item.height, bounds);
      const key = `${Math.round(clamped.cx)},${Math.round(clamped.cy)}`;
      if (seen.has(key)) return;
      seen.add(key);
      candidates.push(clamped);
    };

    for (const p of placed) {
      const pCx = (p.left + p.right) / 2;
      const pCy = (p.top + p.bottom) / 2;
      const yUp = p.top - gap - item.height / 2;
      const yDown = p.bottom + gap + item.height / 2;
      const xLeft = p.left - gap - item.width / 2;
      const xRight = p.right + gap + item.width / 2;
      for (const x of [anchor.cx, pCx, xLeft, xRight, p.left + item.width / 2, p.right - item.width / 2]) {
        pushCandidate(x, yUp);
        pushCandidate(x, yDown);
      }
      for (const y of [anchor.cy, pCy, yUp, yDown, p.top + item.height / 2, p.bottom - item.height / 2]) {
        pushCandidate(xLeft, y);
        pushCandidate(xRight, y);
      }
    }

    const stepX = item.width * 0.55 + gap;
    const stepY = item.height + gap;
    for (let ring = 1; ring <= 3; ring++) {
      for (const dirX of [-1, 0, 1]) {
        for (const dirY of [-1, 0, 1]) {
          if (dirX === 0 && dirY === 0) continue;
          pushCandidate(anchor.cx + dirX * ring * stepX, anchor.cy + dirY * ring * stepY);
        }
      }
    }

    let best = anchor;
    let bestRect = anchorRect;
    let bestOverlap = anchorOverlap;
    let bestScore = Infinity;

    for (const cand of candidates) {
      const rect = rectOf(cand.cx, cand.cy, item.width, item.height);
      let overlap = 0;
      for (const p of placed) {
        overlap += overlapArea(rect, p, gap);
      }
      const dx = cand.cx - item.x;
      const dy = cand.cy - item.y;
      const dist = dx * dx + dy * dy;
      const score = dist * (isPreferredDirection(dx, dy, item.prefer) ? 0.8 : 1);
      if (
        (overlap === 0 && bestOverlap > 0) ||
        (overlap === 0 && bestOverlap === 0 && score < bestScore) ||
        (bestOverlap > 0 && (overlap < bestOverlap || (overlap === bestOverlap && score < bestScore)))
      ) {
        best = cand;
        bestRect = rect;
        bestOverlap = overlap;
        bestScore = score;
      }
    }

    offsets.set(item.id, { dx: best.cx - item.x, dy: best.cy - item.y });
    placed.push(bestRect);
  }

  return offsets;
}
