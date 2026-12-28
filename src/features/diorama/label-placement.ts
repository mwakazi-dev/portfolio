/** A rectangle in CSS pixels, origin at the top left of the viewport. */
export type ScreenRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

type Viewport = { width: number; height: number };

type PlaceLabelInput = {
  /** The highlighted object's screen bounds */
  own: ScreenRect;
  /** Other clickable objects the label must not cover */
  obstacles: ReadonlyArray<ScreenRect>;
  labelWidth: number;
  labelHeight: number;
  viewport: Viewport;
};

type Side = "above" | "below" | "left" | "right";

/** Largest allowed gap between a hover label and its own object, in CSS pixels. */
export const MAX_LABEL_GAP_PX = 20;

const LABEL_GAP_PX = 8;
const VIEWPORT_INSET_PX = 8;
const SLIDE_STEP_PX = 4;
const SIDES_AFTER_ABOVE: ReadonlyArray<Side> = ["below", "left", "right"];

/** Whether two screen rectangles overlap. Touching edges do not count. */
export function rectsOverlap(a: ScreenRect, b: ScreenRect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/** Gap between a label and its object. Overlap counts as 0. */
export function gapBetween(label: ScreenRect, own: ScreenRect): number {
  const horizontal =
    label.right < own.left
      ? own.left - label.right
      : own.right < label.left
        ? label.left - own.right
        : 0;
  const vertical =
    label.bottom < own.top
      ? own.top - label.bottom
      : own.bottom < label.top
        ? label.top - own.bottom
        : 0;
  if (horizontal === 0 && vertical === 0) {
    return 0;
  }
  if (horizontal === 0) {
    return vertical;
  }
  if (vertical === 0) {
    return horizontal;
  }
  return Math.hypot(horizontal, vertical);
}

const labelRect = (x: number, y: number, width: number, height: number): ScreenRect => ({
  left: x,
  top: y,
  right: x + width,
  bottom: y + height,
});

const insideViewport = (rect: ScreenRect, viewport: Viewport) =>
  rect.left >= VIEWPORT_INSET_PX &&
  rect.top >= VIEWPORT_INSET_PX &&
  rect.right <= viewport.width - VIEWPORT_INSET_PX &&
  rect.bottom <= viewport.height - VIEWPORT_INSET_PX;

const overlapsAny = (rect: ScreenRect, obstacles: ReadonlyArray<ScreenRect>) =>
  obstacles.some((obstacle) => rectsOverlap(rect, obstacle));

const candidateOnSide = (
  own: ScreenRect,
  labelWidth: number,
  labelHeight: number,
  side: Side,
): ScreenRect => {
  const centerX = (own.left + own.right) / 2;
  const centerY = (own.top + own.bottom) / 2;
  if (side === "above") {
    return labelRect(
      centerX - labelWidth / 2,
      own.top - LABEL_GAP_PX - labelHeight,
      labelWidth,
      labelHeight,
    );
  }
  if (side === "below") {
    return labelRect(centerX - labelWidth / 2, own.bottom + LABEL_GAP_PX, labelWidth, labelHeight);
  }
  if (side === "left") {
    return labelRect(
      own.left - LABEL_GAP_PX - labelWidth,
      centerY - labelHeight / 2,
      labelWidth,
      labelHeight,
    );
  }
  return labelRect(own.right + LABEL_GAP_PX, centerY - labelHeight / 2, labelWidth, labelHeight);
};

const clampIntoViewport = (rect: ScreenRect, viewport: Viewport): ScreenRect => {
  const width = rect.right - rect.left;
  const height = rect.bottom - rect.top;
  const left = Math.min(
    Math.max(rect.left, VIEWPORT_INSET_PX),
    viewport.width - width - VIEWPORT_INSET_PX,
  );
  const top = Math.min(
    Math.max(rect.top, VIEWPORT_INSET_PX),
    viewport.height - height - VIEWPORT_INSET_PX,
  );
  return labelRect(left, top, width, height);
};

const isFree = (
  rect: ScreenRect,
  own: ScreenRect,
  obstacles: ReadonlyArray<ScreenRect>,
  viewport: Viewport,
) =>
  insideViewport(rect, viewport) &&
  !rectsOverlap(rect, own) &&
  !overlapsAny(rect, obstacles) &&
  gapBetween(rect, own) <= MAX_LABEL_GAP_PX;

const centerDistance = (rect: ScreenRect, own: ScreenRect) => {
  const labelX = (rect.left + rect.right) / 2;
  const labelY = (rect.top + rect.bottom) / 2;
  const ownX = (own.left + own.right) / 2;
  const ownY = (own.top + own.bottom) / 2;
  return Math.hypot(labelX - ownX, labelY - ownY);
};

const rectDistance = (a: ScreenRect, b: ScreenRect) => {
  const ax = (a.left + a.right) / 2;
  const ay = (a.top + a.bottom) / 2;
  const bx = (b.left + b.right) / 2;
  const by = (b.top + b.bottom) / 2;
  return Math.hypot(ax - bx, ay - by);
};

const closestFree = (
  candidates: ReadonlyArray<ScreenRect>,
  own: ScreenRect,
  obstacles: ReadonlyArray<ScreenRect>,
  viewport: Viewport,
  anchor: ScreenRect,
) => {
  let best: { rect: ScreenRect; distance: number } | null = null;
  for (const rect of candidates) {
    if (!isFree(rect, own, obstacles, viewport)) {
      continue;
    }
    const distance = rectDistance(rect, anchor);
    if (!best || distance < best.distance) {
      best = { rect, distance };
    }
  }
  return best?.rect ?? null;
};

/** Positions along one side, including slides that stay within the 20px gap. */
const candidatesOnSide = (
  own: ScreenRect,
  labelWidth: number,
  labelHeight: number,
  side: Side,
): Array<ScreenRect> => {
  const centered = candidateOnSide(own, labelWidth, labelHeight, side);
  const candidates = [centered];
  if (side === "above" || side === "below") {
    const minX = own.left - MAX_LABEL_GAP_PX - labelWidth;
    const maxX = own.right + MAX_LABEL_GAP_PX;
    for (let x = minX; x <= maxX; x += SLIDE_STEP_PX) {
      candidates.push(labelRect(x, centered.top, labelWidth, labelHeight));
    }
    return candidates;
  }
  const minY = own.top - MAX_LABEL_GAP_PX - labelHeight;
  const maxY = own.bottom + MAX_LABEL_GAP_PX;
  for (let y = minY; y <= maxY; y += SLIDE_STEP_PX) {
    candidates.push(labelRect(centered.left, y, labelWidth, labelHeight));
  }
  return candidates;
};

/**
 * Top-left of a hover label that sits next to its own object.
 * The label prefers the space above the object, with a gap of at most 20px.
 * If another clickable object is in the way, it uses the closest free side:
 * below, left or right. Trees, buildings and grass may sit under the label.
 */
export function placeLabel({ own, obstacles, labelWidth, labelHeight, viewport }: PlaceLabelInput) {
  const above = candidateOnSide(own, labelWidth, labelHeight, "above");
  if (isFree(above, own, obstacles, viewport)) {
    return { x: above.left, y: above.top };
  }

  const aboveSlide = closestFree(
    candidatesOnSide(own, labelWidth, labelHeight, "above").filter(
      (rect) => rect.left < own.right && rect.right > own.left,
    ),
    own,
    obstacles,
    viewport,
    above,
  );
  if (aboveSlide) {
    return { x: aboveSlide.left, y: aboveSlide.top };
  }

  let closest: { rect: ScreenRect; distance: number } | null = null;
  for (const side of SIDES_AFTER_ABOVE) {
    const rect = candidateOnSide(own, labelWidth, labelHeight, side);
    if (!isFree(rect, own, obstacles, viewport)) {
      continue;
    }
    const distance = centerDistance(rect, own);
    if (!closest || distance < closest.distance) {
      closest = { rect, distance };
    }
  }
  if (closest) {
    return { x: closest.rect.left, y: closest.rect.top };
  }

  for (const side of SIDES_AFTER_ABOVE) {
    const centered = candidateOnSide(own, labelWidth, labelHeight, side);
    const slid = closestFree(
      candidatesOnSide(own, labelWidth, labelHeight, side),
      own,
      obstacles,
      viewport,
      centered,
    );
    if (!slid) {
      continue;
    }
    const distance = centerDistance(slid, own);
    if (!closest || distance < closest.distance) {
      closest = { rect: slid, distance };
    }
  }
  if (closest) {
    return { x: closest.rect.left, y: closest.rect.top };
  }

  for (const side of ["above", ...SIDES_AFTER_ABOVE] as const) {
    const rect = clampIntoViewport(candidateOnSide(own, labelWidth, labelHeight, side), viewport);
    if (
      insideViewport(rect, viewport) &&
      !rectsOverlap(rect, own) &&
      !overlapsAny(rect, obstacles) &&
      gapBetween(rect, own) <= MAX_LABEL_GAP_PX
    ) {
      return { x: rect.left, y: rect.top };
    }
  }

  const fallback = clampIntoViewport(above, viewport);
  return { x: fallback.left, y: fallback.top };
}
