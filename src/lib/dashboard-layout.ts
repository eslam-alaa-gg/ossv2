// Pure helpers for the Dashboard grid (sizing presets, limits, reorder math).
// No React or DOM access here so the logic can be unit-tested with plain Node.

export type DashSize = "compact" | "standard" | "large" | "wide";
export type DashBreakpoint = "desktop" | "tablet" | "mobile";

/** Row unit (px) of the packing grid and the visual gap kept between widgets. */
export const ROW_UNIT = 4;
export const WIDGET_GAP = 12;
/** Free-resize height step (px) and the absolute height bounds. */
export const HEIGHT_STEP = 20;
export const MIN_HEIGHT = 80;
export const MAX_HEIGHT = 1200;

export const SIZE_ORDER: DashSize[] = ["compact", "standard", "large", "wide"];
const SIZE_TO_COLS: Record<DashSize, number> = { compact: 1, standard: 2, large: 3, wide: 4 };

export type WidgetLimits = { minCols: number; maxCols: number; minHeight: number; maxHeight: number };
const DEFAULT_LIMITS: WidgetLimits = { minCols: 1, maxCols: 4, minHeight: MIN_HEIGHT, maxHeight: 900 };
// Widgets whose content is a self-contained player or a chart get a safer
// minimum so their controls never collapse. The music widget stays an opaque
// container: only its outer size is limited here.
const LIMITS: Record<string, Partial<WidgetLimits>> = {
  music: { minCols: 2, minHeight: 200, maxHeight: 1200 },
  weekly: { minCols: 1, minHeight: 160 },
  habits: { minCols: 1, minHeight: 120 },
  reminders: { minCols: 1, minHeight: 120 },
  achievements: { minCols: 1, minHeight: 120 },
};

export function widgetLimits(key: string): WidgetLimits {
  return { ...DEFAULT_LIMITS, ...(LIMITS[key] ?? {}) };
}

export function colsForSize(size: string | undefined): number {
  return SIZE_TO_COLS[(size as DashSize) in SIZE_TO_COLS ? (size as DashSize) : "standard"];
}
export function sizeForCols(cols: number): DashSize {
  return SIZE_ORDER[Math.max(0, Math.min(3, Math.round(cols) - 1))];
}
export function clampCols(key: string, cols: number): number {
  const l = widgetLimits(key);
  return Math.max(l.minCols, Math.min(l.maxCols, Math.round(cols) || l.minCols));
}
/** Preset sizes a widget may use (those inside its column limits). */
export function allowedSizes(key: string): DashSize[] {
  const l = widgetLimits(key);
  return SIZE_ORDER.filter((s) => SIZE_TO_COLS[s] >= l.minCols && SIZE_TO_COLS[s] <= l.maxCols);
}

/** Columns a widget occupies at a given breakpoint (grid: 4 / 2 / 1 columns). */
export function displayedCols(cols: number, bp: DashBreakpoint): number {
  if (bp === "mobile") return 1;
  if (bp === "tablet") return cols <= 1 ? 1 : 2; // matches the pre-existing 2-column tablet behaviour
  return cols;
}
/** Maps a tablet column span back to the saved (desktop) columns without destroying them. */
export function colsFromDisplayed(span: number, currentCols: number, bp: DashBreakpoint): number {
  if (bp === "desktop") return span;
  if (bp === "mobile") return currentCols;
  if (span <= 1) return 1;
  return currentCols >= 2 ? currentCols : 2;
}

export function clampHeight(key: string, px: number): number {
  const l = widgetLimits(key);
  const snapped = Math.round(px / HEIGHT_STEP) * HEIGHT_STEP;
  return Math.max(l.minHeight, Math.min(l.maxHeight, snapped));
}

/** Grid rows a box of `px` height occupies in the packing grid (gap included). */
export function spanForHeight(px: number, unit = ROW_UNIT, gap = WIDGET_GAP): number {
  return Math.max(1, Math.ceil((px + gap) / unit));
}

/** Column count that fits the pointer-driven width, snapped to whole columns. */
export function colsFromWidth(widthPx: number, colWidth: number, gap = WIDGET_GAP): number {
  return Math.max(1, Math.round((widthPx + gap) / (colWidth + gap)));
}

/** True when the pointer is in the "earlier" half of a widget (diagonal split, direction-aware). */
export function insertBefore(px: number, py: number, rect: { left: number; top: number; width: number; height: number }, rtl: boolean): boolean {
  const dx = ((px - (rect.left + rect.width / 2)) / Math.max(1, rect.width)) * (rtl ? -1 : 1);
  const dy = (py - (rect.top + rect.height / 2)) / Math.max(1, rect.height);
  return dx + dy < 0;
}

export function moveKey(order: string[], key: string, targetKey: string, before: boolean): string[] {
  if (key === targetKey) return order;
  const from = order.indexOf(key);
  if (from < 0 || order.indexOf(targetKey) < 0) return order;
  const next = order.filter((k) => k !== key);
  const at = next.indexOf(targetKey) + (before ? 0 : 1);
  next.splice(at, 0, key);
  return next.every((k, i) => k === order[i]) ? order : next;
}

/** Moves `key` by `delta` slots among the currently *visible* widgets, keeping hidden ones in place. */
export function stepKey(order: string[], visible: string[], key: string, delta: number): string[] {
  const i = visible.indexOf(key);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= visible.length) return order;
  return moveKey(order, key, visible[j], delta < 0);
}

/**
 * Normalises a saved widget order: unknown/obsolete ids and duplicates are dropped, widgets missing from an
 * older saved layout are appended in their default position, and the user's relative order is preserved.
 * Disabled widgets stay in the list (so re-enabling one restores its slot); the result always holds every
 * known widget exactly once.
 */
export function normalizeOrder(order: unknown, known: readonly string[]): string[] {
  const supplied = Array.isArray(order) ? order : [];
  return [...new Set([...supplied.filter((k): k is string => typeof k === "string" && known.includes(k)), ...known])];
}
