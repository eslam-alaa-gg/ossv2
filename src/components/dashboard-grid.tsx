"use client";
// Extends the existing dashboard with a compact packing grid, pointer-based
// drag-to-move (dedicated handle), corner resize handle and keyboard
// alternatives. It only owns layout: widget bodies, data and actions stay in
// the dashboard page. Layout persists through the existing `dashboard` prefs.
import { GripHorizontal } from "lucide-react";
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore,
  type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode,
} from "react";
import { Card } from "@/components/ui";
import {
  HEIGHT_STEP, WIDGET_GAP, clampCols, clampHeight, colsForSize, colsFromDisplayed, colsFromWidth, displayedCols,
  insertBefore, moveKey, sizeForCols, spanForHeight, stepKey, type DashBreakpoint, type DashSize,
} from "@/lib/dashboard-layout";

export type DashLayout = { order: string[]; sizes: Record<string, DashSize>; heights: Record<string, number> };
type Mode = "move" | "size";
type Gesture = { key: string; pointerId: number; mode: Mode; natural: number; startX: number; startY: number; startW: number; startH: number };

type Ctx = {
  eff: DashLayout; spans: Record<string, number>; active: { key: string; mode: Mode } | null; rtl: boolean;
  register: (key: string, el: HTMLElement | null) => void;
  startGesture: (key: string, mode: Mode, e: PointerEvent<HTMLElement>) => void;
  moveGesture: (e: PointerEvent<HTMLElement>) => void;
  endGesture: (commit: boolean, e?: PointerEvent<HTMLElement>) => void;
  keyboard: (key: string, mode: Mode, e: KeyboardEvent<HTMLElement>) => void;
  t: (s: string) => string;
};
const DashCtx = createContext<Ctx | null>(null);

function subscribeBp(cb: () => void) {
  const queries = [window.matchMedia("(min-width: 768px)"), window.matchMedia("(min-width: 1200px)")];
  queries.forEach((q) => q.addEventListener("change", cb));
  return () => queries.forEach((q) => q.removeEventListener("change", cb));
}
const snapshotBp = (): DashBreakpoint => (window.matchMedia("(min-width: 1200px)").matches ? "desktop" : window.matchMedia("(min-width: 768px)").matches ? "tablet" : "mobile");
const BP_COLS: Record<DashBreakpoint, number> = { desktop: 4, tablet: 2, mobile: 1 };
const SIZE_LABEL: Record<DashSize, string> = { compact: "Small", standard: "Medium", large: "Large", wide: "Wide" };

function naturalHeight(el: HTMLElement): number {
  // Content-driven height (ignores the user's minimum height) so a widget can never be made shorter than its content.
  const prev = el.style.minHeight;
  el.style.minHeight = "0px";
  const h = el.offsetHeight;
  el.style.minHeight = prev;
  return h;
}

export function DashboardGrid({ layout, visible, rtl, t, labels, onCommit, children }: {
  layout: DashLayout; visible: string[]; rtl: boolean; t: (s: string) => string; labels: Record<string, string>;
  onCommit: (next: DashLayout) => Promise<unknown> | void; children: ReactNode;
}) {
  const bp = useSyncExternalStore(subscribeBp, snapshotBp, () => "desktop" as DashBreakpoint);
  const [draft, setDraft] = useState<DashLayout | null>(null);
  const [active, setActive] = useState<{ key: string; mode: Mode } | null>(null);
  const [spans, setSpans] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<string, HTMLElement>());
  const roRef = useRef<ResizeObserver | null>(null);
  const draftRef = useRef<DashLayout | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const seq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ layout, visible, rtl, bp, onCommit, t, labels });
  useEffect(() => { latest.current = { layout, visible, rtl, bp, onCommit, t, labels }; });

  const eff = draft ?? layout;

  const measure = useCallback(() => {
    setSpans((prev) => {
      let changed = false;
      const next = { ...prev };
      els.current.forEach((el, key) => { const s = spanForHeight(el.offsetHeight); if (next[key] !== s) { next[key] = s; changed = true; } });
      return changed ? next : prev;
    });
  }, []);
  const register = useCallback((key: string, el: HTMLElement | null) => {
    const old = els.current.get(key);
    if (old && roRef.current) roRef.current.unobserve(old);
    if (!el) { els.current.delete(key); return; }
    els.current.set(key, el);
    if (!roRef.current) roRef.current = new ResizeObserver(() => measure());
    roRef.current.observe(el);
    measure();
  }, [measure]);
  useEffect(() => () => { roRef.current?.disconnect(); roRef.current = null; }, []);

  // Any new draft invalidates a pending save-complete callback, so a slow save can never wipe the draft of a
  // gesture that started after it (which would silently drop the user's next resize/move).
  const setLayoutDraft = useCallback((next: DashLayout | null) => { if (next) seq.current++; draftRef.current = next; setDraft(next); }, []);
  const commit = useCallback((next: DashLayout) => {
    const base = latest.current.layout;
    if (JSON.stringify(next) === JSON.stringify({ order: base.order, sizes: base.sizes, heights: base.heights })) { setLayoutDraft(null); return; }
    const mine = ++seq.current;
    Promise.resolve(latest.current.onCommit(next)).catch(() => undefined).finally(() => { if (seq.current === mine) setLayoutDraft(null); });
  }, [setLayoutDraft]);
  const schedule = useCallback((next: DashLayout) => {
    setLayoutDraft(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { timer.current = null; if (draftRef.current) commit(draftRef.current); }, 700);
  }, [commit, setLayoutDraft]);
  useEffect(() => () => { if (timer.current) { clearTimeout(timer.current); if (draftRef.current) commit(draftRef.current); } }, [commit]);

  const lockSelection = (on: boolean) => { document.body.style.userSelect = on ? "none" : ""; document.body.style.webkitUserSelect = on ? "none" : ""; };

  const startGesture = useCallback((key: string, mode: Mode, e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (gesture.current) return;
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is best-effort */ }
    const el = els.current.get(key);
    gesture.current = { key, pointerId: e.pointerId, mode, natural: el ? naturalHeight(el) : 0, startX: e.clientX, startY: e.clientY, startW: el?.offsetWidth ?? 0, startH: el?.offsetHeight ?? 0 };
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    const base = draftRef.current ?? latest.current.layout;
    setLayoutDraft({ order: [...base.order], sizes: { ...base.sizes }, heights: { ...base.heights } });
    setActive({ key, mode });
    lockSelection(true);
  }, [setLayoutDraft]);

  const moveGesture = useCallback((e: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    const cur = draftRef.current;
    if (!g || !cur || e.pointerId !== g.pointerId) return;
    const { clientX: x, clientY: y } = e;
    if (y < 72) window.scrollBy(0, -14); else if (y > window.innerHeight - 72) window.scrollBy(0, 14);
    const { bp: point, rtl: isRtl, visible: vis } = latest.current;
    if (g.mode === "move") {
      let next = cur.order;
      let over = false;
      for (const [k, el] of els.current) {
        const r = el.getBoundingClientRect();
        if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
        over = true;
        // Pointer inside the dragged widget's own box: leave the order alone (prevents flicker).
        if (k !== g.key) next = moveKey(cur.order, g.key, k, insertBefore(x, y, r, isRtl));
        break;
      }
      if (!over && gridRef.current) {
        const gr = gridRef.current.getBoundingClientRect();
        const shown = cur.order.filter((k) => vis.includes(k) && k !== g.key);
        if (shown.length && y > gr.bottom) next = moveKey(cur.order, g.key, shown[shown.length - 1], false);
        else if (shown.length && y < gr.top) next = moveKey(cur.order, g.key, shown[0], true);
      }
      if (next !== cur.order) setLayoutDraft({ ...cur, order: next });
      return;
    }
    const el = els.current.get(g.key);
    const grid = gridRef.current;
    if (!el || !grid) return;
    const perRow = BP_COLS[point];
    const colW = (grid.clientWidth - (perRow - 1) * WIDGET_GAP) / perRow;
    const curCols = clampCols(g.key, colsForSize(cur.sizes[g.key]));
    // Sizes are measured from the gesture start (pointer delta), not from the live box: the widget can
    // jump to another grid row while neighbours reflow, which would otherwise make the target flicker.
    const span = Math.min(perRow, colsFromWidth(g.startW + (isRtl ? g.startX - x : x - g.startX), colW));
    const nextCols = point === "mobile" ? curCols : clampCols(g.key, colsFromDisplayed(span, curCols, point));
    const wantH = g.startH + (y - g.startY);
    const heights = { ...cur.heights };
    if (wantH <= g.natural + HEIGHT_STEP / 2) delete heights[g.key]; else heights[g.key] = clampHeight(g.key, wantH);
    const sizes = nextCols === curCols ? cur.sizes : { ...cur.sizes, [g.key]: sizeForCols(nextCols) };
    if (sizes !== cur.sizes || heights[g.key] !== cur.heights[g.key]) setLayoutDraft({ ...cur, sizes, heights });
  }, [setLayoutDraft]);

  const endGesture = useCallback((doCommit: boolean, e?: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || (e && e.pointerId !== g.pointerId)) return;
    gesture.current = null;
    setActive(null);
    lockSelection(false);
    const cur = draftRef.current;
    if (doCommit && cur) {
      const { labels: l, t: tr } = latest.current;
      const vis = latest.current.visible;
      if (g.mode === "move") setMessage(`${l[g.key]}: ${tr("moved to position {n} of {total}").replace("{n}", String(Math.max(1, cur.order.filter((k) => vis.includes(k)).indexOf(g.key) + 1))).replace("{total}", String(vis.length))}`);
      else setMessage(`${l[g.key]}: ${tr(SIZE_LABEL[cur.sizes[g.key] ?? "standard"])}`);
      commit(cur);
    } else setLayoutDraft(null);
  }, [commit, setLayoutDraft]);
  useEffect(() => {
    // Escape cancels an in-flight pointer gesture; leaving the page mid-gesture never leaves text selection locked.
    const onKey = (ev: globalThis.KeyboardEvent) => { if (ev.key === "Escape" && gesture.current) endGesture(false); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); lockSelection(false); };
  }, [endGesture]);

  const keyboard = useCallback((key: string, mode: Mode, e: KeyboardEvent<HTMLElement>) => {
    const arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    if (!arrows.includes(e.key) && !(mode === "move" && (e.key === "Home" || e.key === "End"))) return;
    e.preventDefault();
    const { layout: base, visible: vis, rtl: isRtl, bp: point, t: tr } = latest.current;
    const cur = draftRef.current ?? base;
    // Horizontal arrows follow reading direction so "next" is always the arrow pointing toward the end.
    const forward = (k: string) => (isRtl ? k === "ArrowLeft" : k === "ArrowRight") || k === "ArrowDown";
    if (mode === "move") {
      const shown = cur.order.filter((k) => vis.includes(k));
      const delta = e.key === "Home" ? -shown.indexOf(key) : e.key === "End" ? shown.length - 1 - shown.indexOf(key) : forward(e.key) ? 1 : -1;
      if (!delta) return;
      let order = cur.order;
      if (Math.abs(delta) > 1) order = moveKey(order, key, delta < 0 ? shown[0] : shown[shown.length - 1], delta < 0);
      else order = stepKey(order, shown, key, delta);
      if (order === cur.order) return;
      schedule({ ...cur, order });
      setMessage(`${latest.current.labels[key]}: ${tr("moved to position {n} of {total}").replace("{n}", String(order.filter((k) => vis.includes(k)).indexOf(key) + 1)).replace("{total}", String(vis.length))}`);
      return;
    }
    const el = els.current.get(key);
    const curCols = clampCols(key, colsForSize(cur.sizes[key]));
    let nextCols = curCols;
    let heights = cur.heights;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      if (point !== "mobile") {
        const grow = isRtl ? e.key === "ArrowLeft" : e.key === "ArrowRight";
        const span = Math.max(1, Math.min(BP_COLS[point], displayedCols(curCols, point) + (grow ? 1 : -1)));
        nextCols = clampCols(key, colsFromDisplayed(span, curCols, point));
      }
    } else if (el) {
      const natural = naturalHeight(el);
      const base0 = cur.heights[key] ?? el.offsetHeight;
      const want = base0 + (e.key === "ArrowDown" ? 2 : -2) * HEIGHT_STEP;
      heights = { ...cur.heights };
      if (want <= natural + HEIGHT_STEP / 2) delete heights[key]; else heights[key] = clampHeight(key, want);
    }
    const sizes = nextCols === curCols ? cur.sizes : { ...cur.sizes, [key]: sizeForCols(nextCols) };
    if (sizes === cur.sizes && heights === cur.heights) return;
    schedule({ ...cur, sizes, heights });
    setMessage(`${latest.current.labels[key]}: ${tr(SIZE_LABEL[sizes[key] ?? "standard"])}${heights[key] ? `, ${heights[key]}px` : ""}`);
  }, [schedule]);

  const value = useMemo<Ctx>(() => ({ eff, spans, active, rtl, register, startGesture, moveGesture, endGesture, keyboard, t }), [eff, spans, active, rtl, register, startGesture, moveGesture, endGesture, keyboard, t]);
  return (
    <DashCtx.Provider value={value}>
      <div ref={gridRef} className="dashboard-layout" data-dash-bp={bp}>{children}</div>
      <p className="sr-only" role="status" aria-live="polite">{message}</p>
    </DashCtx.Provider>
  );
}

export function DashWidget({ k, label, className, children }: { k: string; label: string; className?: string; children: ReactNode }) {
  const g = useContext(DashCtx);
  if (!g) throw new Error("DashWidget outside DashboardGrid");
  const { eff, spans, active, register, startGesture, moveGesture, endGesture, keyboard, t } = g;
  const setRef = useCallback((el: HTMLDivElement | null) => register(k, el), [register, k]);
  const size = eff.sizes[k] ?? "standard";
  const cols = clampCols(k, colsForSize(size));
  const height = eff.heights[k];
  const index = eff.order.indexOf(k);
  const style = {
    order: index < 0 ? eff.order.length : index,
    gridRow: spans[k] ? `span ${spans[k]}` : undefined,
    minHeight: height,
    "--dw-d": cols,
    "--dw-t": displayedCols(cols, "tablet"),
    "--dw-h": height ? `${height}px` : undefined,
  } as CSSProperties;
  const me = active?.key === k ? active.mode : null;
  const cls = ["dashboard-widget", "dashboard-widget-" + k, "dashboard-size-" + size, me === "move" && "dashboard-widget-dragging", me === "size" && "dashboard-widget-resizing"].filter(Boolean).join(" ");
  const handle = (mode: Mode) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => startGesture(k, mode, e),
    onPointerMove: moveGesture,
    onPointerUp: (e: PointerEvent<HTMLElement>) => endGesture(true, e),
    onPointerCancel: (e: PointerEvent<HTMLElement>) => endGesture(false, e),
    onLostPointerCapture: (e: PointerEvent<HTMLElement>) => endGesture(false, e),
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => keyboard(k, mode, e),
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  });
  return (
    <div ref={setRef} className={cls} style={style} data-widget={k}>
      <button type="button" className="dash-grip" aria-label={t("Move {widget}. Drag, or use the arrow keys to reorder.").replace("{widget}", label)} {...handle("move")}>
        <GripHorizontal aria-hidden className="size-4" />
      </button>
      {k === "music" ? <div className={"dash-body dash-music-body " + (className ?? "")}>{children}</div> : <Card className={"dash-body " + (className ?? "")}>{children}</Card>}
      <button type="button" className="dash-resize" aria-label={t("Resize {widget}. Use the arrow keys to change width and height.").replace("{widget}", label)} {...handle("size")}><span aria-hidden /></button>
    </div>
  );
}
