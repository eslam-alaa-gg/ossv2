// Dashboard grid layout engine.
// Pure functions only: no React, no DOM, no side effects. Everything here is
// unit-tested by tests/dashboard-grid-helpers.mjs (Node type stripping).
//
// Design contract:
// - Breakpoints mirror the media queries in src/app/globals.css exactly:
//   lg >= 1200px (4 columns), md >= 768px (2 columns), sm (1 column).
// - A layout item places a widget on the grid. `h` is a row span; `null`
//   means "automatic height" (follow the widget's rendered content).
// - normalize/complete guarantees: every enabled widget id appears exactly
//   once in a completed layout, in-bounds for the breakpoint, with no
//   overlaps. This is what keeps legacy or partially-saved preferences
//   (for example a layout missing the `streak` widget) working.

export type DashBp = "lg" | "md" | "sm";
export type DashItem = { id: string; x: number; y: number; w: number; h: number | null };
export type DashLayouts = Partial<Record<DashBp, DashItem[]>>;

export const DASH_BPS = ["lg", "md", "sm"] as const;
export const DASH_COLS: Record<DashBp, number> = { lg: 4, md: 2, sm: 1 };

// Must stay in sync with globals.css `.dashboard-layout` media queries.
export const BP_QUERY = { lg: "(min-width: 1200px)", md: "(min-width: 768px)" } as const;

// Row geometry: grid-auto-rows / row gap in globals.css.
export const ROW_PX = 8;
export const ROW_GAP = 12;
export const ROW_PITCH = ROW_PX + ROW_GAP;
export const MIN_ROWS = 4;
export const MAX_ROWS = 90;
export const MAX_Y = 200;
// Row hint for automatic-height widgets before their content is measured.
export const AUTO_ROWS = 20;

export function bpForWidth(width: number): DashBp {
  return width >= 1200 ? "lg" : width >= 768 ? "md" : "sm";
}

/** Grid rows needed so a rendered height of `px` fits without clipping. */
export function rowsForHeight(px: number): number {
  if (!Number.isFinite(px) || px <= 0) return MIN_ROWS;
  return Math.min(MAX_ROWS, Math.max(MIN_ROWS, Math.ceil((px + ROW_GAP) / ROW_PITCH)));
}

const clampInt = (value: unknown, min: number, max: number, fallback: number): number => {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
};

/** Default column width for a size preset at a breakpoint (mirrors the old CSS spans). */
export function defaultWidth(size: string | undefined, bp: DashBp): number {
  if (bp === "sm") return 1;
  const cols = DASH_COLS[bp];
  if (size === "wide") return cols;
  if (size === "compact") return 1;
  return Math.min(2, cols);
}

/** Effective row span of an item; automatic items use a measured hint when available. */
export function rowsOf(item: DashItem, heights?: Record<string, number | null> | undefined): number {
  if (typeof item.h === "number") return Math.min(MAX_ROWS, Math.max(MIN_ROWS, Math.round(item.h)));
  const measured = heights?.[item.id];
  return typeof measured === "number" && measured > 0 ? Math.round(measured) : AUTO_ROWS;
}

/** Validate + clamp one stored item for a breakpoint. Returns null when unusable. */
export function sanitizeItem(raw: unknown, bp: DashBp): DashItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as { id?: unknown; x?: unknown; y?: unknown; w?: unknown; h?: unknown };
  if (typeof r.id !== "string" || r.id.length === 0 || r.id.length > 40) return null;
  const cols = DASH_COLS[bp];
  const w = clampInt(r.w, 1, cols, defaultWidth(undefined, bp));
  const x = clampInt(r.x, 0, cols - w, 0);
  const y = clampInt(r.y, 0, MAX_Y, 0);
  const h = r.h === null || r.h === undefined ? null : clampInt(r.h, MIN_ROWS, MAX_ROWS, MIN_ROWS);
  return { id: r.id, x, y, w, h };
}

type Rect = { x: number; y: number; w: number; rows: number };

const hits = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.rows && b.y < a.y + a.rows;

/**
 * Vertical gravity packing ("compact grid"): keep each widget's column,
 * lift it to the topmost row where it fits. Opening a hole (by moving or
 * removing a widget) reflows the neighbours below upward. `pinnedId` keeps
 * one widget at its exact position (drag preview / commit): it is reserved
 * first, so every other widget packs around it and never on top of it.
 */
export function settle(items: DashItem[], bp: DashBp, heights?: Record<string, number | null>, pinnedId?: string | null): DashItem[] {
  const ranked = new Map(items.map((item, index) => [item.id, index]));
  const all = items
    .map((item) => sanitizeItem(item, bp))
    .filter((item): item is DashItem => item !== null)
    .sort((a, b) => a.y - b.y || (ranked.get(a.id) ?? 0) - (ranked.get(b.id) ?? 0) || a.x - b.x);
  const pinned = pinnedId ? all.find((item) => item.id === pinnedId) ?? null : null;
  const rest = pinned ? all.filter((item) => item.id !== pinned.id) : all;
  const placed: Rect[] = [];
  if (pinned) placed.push({ x: pinned.x, y: pinned.y, w: pinned.w, rows: rowsOf(pinned, heights) });
  const coords = new Map<string, { x: number; y: number }>();
  if (pinned) coords.set(pinned.id, { x: pinned.x, y: pinned.y });
  for (const item of rest) {
    const rows = rowsOf(item, heights);
    let y = Math.max(0, Math.round(item.y));
    let guard = 0;
    while (guard++ < 500 && placed.some((p) => hits({ x: item.x, y, w: item.w, rows }, p))) y++;
    // Lift into holes opened above (compact packing): stop at the first
    // collision so relative order is preserved.
    while (y > 0 && !placed.some((p) => hits({ x: item.x, y: y - 1, w: item.w, rows }, p))) y--;
    if (y > MAX_Y) y = MAX_Y;
    placed.push({ x: item.x, y, w: item.w, rows });
    coords.set(item.id, { x: item.x, y });
  }
  return all.map((item) => {
    const c = coords.get(item.id) ?? { x: item.x, y: item.y };
    return { id: item.id, x: c.x, y: c.y, w: item.w, h: item.h };
  });
}

/** Drop unknown/disabled ids, dedupe (first wins), clamp everything in-bounds. */
export function dedupeLayout(raw: unknown, enabledIds: readonly string[], bp: DashBp): DashItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: DashItem[] = [];
  for (const entry of raw) {
    const item = sanitizeItem(entry, bp);
    if (!item || !enabledIds.includes(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

function firstFreeSlot(placed: Rect[], w: number, bp: DashBp): { x: number; y: number } {
  const cols = DASH_COLS[bp];
  for (let y = 0; y <= MAX_Y; y++) {
    for (let x = 0; x + w <= cols; x++) {
      if (!placed.some((p) => hits({ x, y, w, rows: AUTO_ROWS }, p))) return { x, y };
    }
  }
  return { x: 0, y: MAX_Y };
}

/**
 * Complete layout for one breakpoint: stored items (sanitized, deduped) plus
 * first-fit placements for every enabled widget missing from storage — in the
 * preferred order. The result contains each id exactly once with no overlaps.
 */
export function completeLayout(params: {
  ids: readonly string[];
  stored: unknown;
  sizes: Record<string, string>;
  bp: DashBp;
  heights?: Record<string, number | null>;
}): DashItem[] {
  const { ids, stored, sizes, bp, heights } = params;
  const kept = dedupeLayout(stored, ids, bp);
  const keptIds = new Set(kept.map((item) => item.id));
  const placed: Rect[] = kept.map((item) => ({ x: item.x, y: item.y, w: item.w, rows: rowsOf(item, heights) }));
  const additions: DashItem[] = [];
  for (const id of ids) {
    if (keptIds.has(id)) continue;
    const w = defaultWidth(sizes[id], bp);
    const slot = firstFreeSlot(placed, w, bp);
    placed.push({ x: slot.x, y: slot.y, w, rows: AUTO_ROWS });
    additions.push({ id, x: slot.x, y: slot.y, w, h: null });
  }
  return settle([...kept, ...additions], bp, heights);
}

/** Move one widget to an absolute cell (drag preview). Its row stays pinned while others pack. */
export function dragTo(items: DashItem[], id: string, x: number, y: number, bp: DashBp, heights?: Record<string, number | null>): DashItem[] {
  const target = items.find((item) => item.id === id);
  if (!target) return items;
  const cols = DASH_COLS[bp];
  const next = items.map((item) =>
    item.id === id ? { ...item, x: Math.min(cols - item.w, Math.max(0, Math.round(x))), y: Math.min(MAX_Y, Math.max(0, Math.round(y))) } : item,
  );
  return settle(next, bp, heights, id);
}

/**
 * Keyboard move: swap the widget with its neighbour. Up/down exchange with
 * the nearest widget fully below/above; left/right with the nearest widget
 * in the same row band. Swaps keep the packed grid hole-free and give
 * predictable screen-reader output.
 */
export function swapItem(items: DashItem[], id: string, dir: "up" | "down" | "left" | "right", bp: DashBp, heights?: Record<string, number | null>): DashItem[] {
  const target = items.find((item) => item.id === id);
  if (!target) return items;
  const cols = DASH_COLS[bp];
  const vertical = dir === "up" || dir === "down";
  let other: DashItem | undefined;
  if (vertical) {
    // Geometric swap: exchange with the nearest widget fully below/above.
    const targetRows = rowsOf(target, heights);
    const overlap = (o: DashItem) => Math.min(target.x + target.w, o.x + o.w) - Math.max(target.x, o.x);
    const candidates = items.filter((item) =>
      item.id !== id && (dir === "down" ? item.y >= target.y + targetRows : item.y + rowsOf(item, heights) <= target.y),
    );
    if (!candidates.length) return items;
    other = candidates.sort((a, b) =>
      dir === "down" ? a.y - b.y || overlap(b) - overlap(a) || a.x - b.x : b.y - a.y || overlap(b) - overlap(a) || a.x - b.x,
    )[0];
  } else {
    const band = items.filter((item) =>
      item.id !== id &&
      item.y < target.y + rowsOf(target, heights) && target.y < item.y + rowsOf(item, heights) &&
      (dir === "right" ? item.x > target.x : item.x < target.x),
    );
    if (!band.length) return items;
    other = band.sort((a, b) => (dir === "right" ? a.x - b.x : b.x - a.x))[0];
  }
  const clampX = (item: DashItem, x: number) => Math.min(cols - item.w, Math.max(0, x));
  const next = items.map((item) => {
    if (item.id === id) return { ...item, x: clampX(item, other!.x), y: Math.max(0, other!.y) };
    if (item.id === other!.id) return { ...item, x: clampX(item, target.x), y: Math.max(0, target.y) };
    return item;
  });
  return settle(next, bp, heights);
}

/**
 * Grow/shrink one widget by the requested whole columns/rows (already a
 * rounded gesture magnitude), clamped to the grid; neighbours re-pack.
 */
export function resizeItem(items: DashItem[], id: string, dw: number, dh: number, bp: DashBp, heights?: Record<string, number | null>): DashItem[] {
  const target = items.find((item) => item.id === id);
  if (!target) return items;
  const cols = DASH_COLS[bp];
  const next = items.map((item) => {
    if (item.id !== id) return item;
    const w = Math.min(cols, Math.max(1, item.w + Math.trunc(dw)));
    const baseRows = rowsOf(item, heights);
    const rows = Math.min(MAX_ROWS, Math.max(MIN_ROWS, baseRows + Math.trunc(dh)));
    return { ...item, x: Math.min(item.x, cols - w), w, h: rows };
  });
  return settle(next, bp, heights);
}

/** Reset one widget's height to automatic. */
export function autoHeight(items: DashItem[], id: string, bp: DashBp, heights?: Record<string, number | null>): DashItem[] {
  const next = items.map((item) => (item.id === id ? { ...item, h: null } : item));
  return settle(next, bp, heights);
}

/** Size preset chosen in the customize modal: store it and apply the matching width. */
export function withPresetWidth(layouts: DashLayouts, id: string, size: string, bp: DashBp): DashLayouts {
  const current = layouts[bp];
  if (!current) return layouts;
  const w = defaultWidth(size, bp);
  const cols = DASH_COLS[bp];
  return {
    ...layouts,
    [bp]: settle(
      current.map((item) => (item.id === id ? { ...item, w, x: Math.min(item.x, cols - w) } : item)),
      bp,
    ),
  };
}

/** Reading order for rendering: top-to-bottom, left-to-right, stable per input order. */
export function readingOrder(items: DashItem[]): DashItem[] {
  return [...items].sort((a, b) => a.y - b.y || a.x - b.x);
}

/** Preferences-level sanitization for all stored breakpoint layouts at once. */
export function normalizeStoredLayouts(raw: unknown, enabledWidgetIds: readonly string[]): DashLayouts {
  const out: DashLayouts = {};
  if (!raw || typeof raw !== "object") return out;
  const record = raw as Record<string, unknown>;
  for (const bp of DASH_BPS) {
    if (Array.isArray(record[bp])) out[bp] = dedupeLayout(record[bp], enabledWidgetIds, bp);
  }
  return out;
}
