"use client";
// Dashboard grid: pointer-based drag-and-drop, free resizing with size
// presets, automatic heights, compact packing with neighbour reflow.
// Placement geometry lives in CSS (globals.css) via the --gx/--gy/--gw/--gh
// custom properties set here; the responsive column counts are pure CSS
// media queries so they always survive compilation.
import { GripVertical } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import {
  BP_QUERY, DASH_COLS, MIN_ROWS, ROW_GAP, ROW_PITCH,
  autoHeight, completeLayout, dragTo, readingOrder, resizeItem, rowsForHeight, rowsOf, settle, swapItem,
  type DashBp, type DashItem, type DashLayouts,
} from "@/lib/dashboard-grid";

const COL_GAP = ROW_GAP; // column gap matches the row gap in globals.css

/** Reactive breakpoint, mirroring the CSS media queries in globals.css. */
export function useDashBp(): DashBp {
  const [bp, setBp] = useState<DashBp>("lg");
  useEffect(() => {
    const lg = window.matchMedia(BP_QUERY.lg);
    const md = window.matchMedia(BP_QUERY.md);
    const update = () => setBp(lg.matches ? "lg" : md.matches ? "md" : "sm");
    update();
    lg.addEventListener("change", update);
    md.addEventListener("change", update);
    return () => {
      lg.removeEventListener("change", update);
      md.removeEventListener("change", update);
    };
  }, []);
  return bp;
}

type Gesture = {
  id: string;
  kind: "move" | "resize";
  pointerId: number;
  startX: number;
  startY: number;
  startItems: DashItem[];
  width: number;
  changed: boolean;
};

export type DashboardGridProps = {
  /** Enabled widgets in the user's preferred order. */
  ids: string[];
  labels: Record<string, string>;
  sizes: Record<string, "compact" | "standard" | "wide">;
  layouts: DashLayouts;
  rtl: boolean;
  t: (s: string) => string;
  onCommit: (bp: DashBp, items: DashItem[]) => void;
  renderWidget: (id: string) => React.ReactNode;
};

export function DashboardGrid({ ids, labels, sizes, layouts, rtl, t, onCommit, renderWidget }: DashboardGridProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const bp = useDashBp();
  const [mounted, setMounted] = useState(false);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [draft, setDraft] = useState<DashItem[] | null>(null);
  // Optimistic layout kept between an onCommit call and the prefs round-trip.
  // Validity is derived at render time (no effect needed): it is ignored as
  // soon as any input it was computed from changes identity.
  const [overlayState, setOverlayState] = useState<{
    items: DashItem[]; layouts: DashLayouts; ids: string[]; sizes: Record<string, "compact" | "standard" | "wide">; bp: DashBp; heights: Record<string, number>;
  } | null>(null);
  const [gestureView, setGestureView] = useState<{ id: string; kind: "move" | "resize" } | null>(null);
  const [announce, setAnnounce] = useState("");
  const gestureRef = useRef<Gesture | null>(null);
  const kbTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftRef = useRef<DashItem[] | null>(null);

  const committed = useMemo(
    () => completeLayout({ ids, stored: layouts[bp], sizes, bp, heights }),
    [ids, layouts, bp, sizes, heights],
  );
  const overlay = overlayState && overlayState.layouts === layouts && overlayState.ids === ids && overlayState.sizes === sizes && overlayState.bp === bp && overlayState.heights === heights ? overlayState.items : null;
  const view = draft ?? overlay ?? committed;

  // Latest-value refs so window listeners and timers never act on stale data.
  // Synced in an effect (after every render) instead of during render.
  const bpRef = useRef(bp);
  const viewRef = useRef(view);
  const heightsRef = useRef(heights);
  const rtlRef = useRef(rtl);
  const labelsRef = useRef(labels);
  const onCommitRef = useRef(onCommit);
  const sizesRef = useRef(sizes);
  const idsRef = useRef(ids);
  const layoutsRef = useRef(layouts);
  useEffect(() => {
    bpRef.current = bp;
    viewRef.current = view;
    heightsRef.current = heights;
    rtlRef.current = rtl;
    labelsRef.current = labels;
    onCommitRef.current = onCommit;
    sizesRef.current = sizes;
    idsRef.current = ids;
    layoutsRef.current = layouts;
  });

  const say = useCallback((message: string) => setAnnounce(message), []);

  const commit = useCallback((items: DashItem[] | null, pinnedId?: string | null) => {
    if (!items) return;
    const settled = settle(items, bpRef.current, heightsRef.current, pinnedId);
    setDraft(null);
    draftRef.current = null;
    setOverlayState({ items: settled, layouts: layoutsRef.current, ids: idsRef.current, sizes: sizesRef.current, bp: bpRef.current, heights: heightsRef.current });
    onCommitRef.current(bpRef.current, settled);
  }, []);

  const flushCommit = useCallback(() => {
    if (kbTimer.current) {
      clearTimeout(kbTimer.current);
      kbTimer.current = null;
    }
    if (draftRef.current) commit(draftRef.current);
  }, [commit]);

  const scheduleCommit = useCallback(() => {
    if (kbTimer.current) clearTimeout(kbTimer.current);
    kbTimer.current = setTimeout(() => {
      kbTimer.current = null;
      if (draftRef.current) commit(draftRef.current);
    }, 450);
  }, [commit]);

  // First paint: resolve the real breakpoint, measure content heights, then
  // place widgets — all before the browser paints, so there is no flash.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const lg = window.matchMedia(BP_QUERY.lg);
    const md = window.matchMedia(BP_QUERY.md);
    bpRef.current = lg.matches ? "lg" : md.matches ? "md" : "sm";
    const measured: Record<string, number> = {};
    root.querySelectorAll<HTMLElement>("[data-dash-content]").forEach((el) => {
      const id = el.dataset.dashContent;
      if (id) measured[id] = rowsForHeight(el.scrollHeight);
    });
    setHeights((prev) => ({ ...prev, ...measured }));
    setMounted(true);
  }, []);

  // Keep measuring as widgets reflow (width changes, content updates, fonts).
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ro = new ResizeObserver((entries) => {
      setHeights((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.dashContent;
          if (!id) continue;
          const rows = rowsForHeight((entry.target as HTMLElement).scrollHeight);
          if (next[id] !== rows) {
            next[id] = rows;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    });
    root.querySelectorAll<HTMLElement>("[data-dash-content]").forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [ids, mounted]);

  const startGesture = (event: ReactPointerEvent<HTMLButtonElement>, id: string, kind: "move" | "resize") => {
    if (event.button !== 0) return;
    const el = rootRef.current;
    if (!el || gestureRef.current) return;
    event.preventDefault();
    gestureRef.current = {
      id,
      kind,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startItems: viewRef.current.map((item) => ({ ...item })),
      width: el.clientWidth,
      changed: false,
    };
    setGestureView({ id, kind });
  };

  // Live pointer drag/resize with packed preview; commits on release.
  useEffect(() => {
    if (!gestureView) return;
    const onMove = (event: PointerEvent) => {
      const g = gestureRef.current;
      if (!g || event.pointerId !== g.pointerId) return;
      const dxPx = event.clientX - g.startX;
      const dyPx = event.clientY - g.startY;
      if (!g.changed && Math.hypot(dxPx, dyPx) < 4) return;
      g.changed = true;
      event.preventDefault();
      const cols = DASH_COLS[bpRef.current];
      const colPitch = (g.width + COL_GAP) / cols;
      const dx = Math.round((rtlRef.current ? -dxPx : dxPx) / colPitch);
      const dy = Math.round(dyPx / ROW_PITCH);
      const target = g.startItems.find((item) => item.id === g.id);
      if (!target) return;
      let next: DashItem[];
      if (g.kind === "move") {
        next = dragTo(g.startItems, g.id, target.x + dx, target.y + dy, bpRef.current, heightsRef.current);
      } else {
        next = resizeItem(g.startItems, g.id, dx, dy, bpRef.current, heightsRef.current);
      }
      setDraft(next);
      draftRef.current = next;
    };
    const finish = (event: PointerEvent, cancelled = false) => {
      const g = gestureRef.current;
      if (!g || event.pointerId !== g.pointerId) return;
      gestureRef.current = null;
      setGestureView(null);
      if (!g.changed || cancelled) {
        setDraft(null);
        draftRef.current = null;
        return;
      }
      const label = labelsRef.current[g.id] ?? g.id;
      const placed = draftRef.current?.find((item) => item.id === g.id);
      if (placed) {
        say(g.kind === "move"
          ? t("{widget} moved to row {row}, column {column}").replace("{widget}", label).replace("{row}", String(placed.y + 1)).replace("{column}", String(placed.x + 1))
          : t("{widget} resized to {width} columns").replace("{widget}", label).replace("{width}", String(placed.w)));
      }
      commit(draftRef.current, g.id);
    };
    const onCancel = (event: PointerEvent) => finish(event, true);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const g = gestureRef.current;
        gestureRef.current = null;
        setGestureView(null);
        setDraft(null);
        draftRef.current = null;
        if (g) say(t("Move cancelled."));
      }
    };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey);
    };
  }, [gestureView, commit, say, t]);

  useEffect(() => () => {
    if (kbTimer.current) clearTimeout(kbTimer.current);
  }, []);

  const onHandleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, id: string, kind: "move" | "resize") => {
    const key = event.key;
    const invert = rtlRef.current ? -1 : 1;
    const dirX = key === "ArrowLeft" ? (invert === 1 ? "left" : "right") : key === "ArrowRight" ? (invert === 1 ? "right" : "left") : null;
    const dirY = key === "ArrowUp" ? "up" : key === "ArrowDown" ? "down" : null;
    const viewNow = viewRef.current;
    const label = labelsRef.current[id] ?? id;
    if (key === "Escape") {
      if (draftRef.current || kbTimer.current) {
        event.preventDefault();
        if (kbTimer.current) clearTimeout(kbTimer.current);
        kbTimer.current = null;
        setDraft(null);
        draftRef.current = null;
        say(t("Move cancelled."));
      }
      return;
    }
    if (kind === "move" && (dirX || dirY)) {
      event.preventDefault();
      const next = swapItem(viewNow, id, dirX ?? dirY!, bpRef.current, heightsRef.current);
      if (next === viewNow) return;
      setDraft(next);
      draftRef.current = next;
      const placed = next.find((item) => item.id === id);
      if (placed) say(t("{widget} moved to row {row}, column {column}").replace("{widget}", label).replace("{row}", String(placed.y + 1)).replace("{column}", String(placed.x + 1)));
      scheduleCommit();
      return;
    }
    if (kind === "resize" && (dirX || dirY)) {
      event.preventDefault();
      const next = resizeItem(viewNow, id, dirX === "right" ? 1 : dirX === "left" ? -1 : 0, dirY === "down" ? 1 : dirY === "up" ? -1 : 0, bpRef.current, heightsRef.current);
      setDraft(next);
      draftRef.current = next;
      const placed = next.find((item) => item.id === id);
      if (placed) say(t("{widget} resized to {width} columns").replace("{widget}", label).replace("{width}", String(placed.w)));
      scheduleCommit();
      return;
    }
    if (kind === "resize" && key === "Enter") {
      event.preventDefault();
      const next = autoHeight(viewNow, id, bpRef.current, heightsRef.current);
      setDraft(next);
      draftRef.current = next;
      say(t("{widget} height set to automatic").replace("{widget}", label));
      flushCommit();
    }
  };

  const items = useMemo(() => {
    const sorted = readingOrder(view);
    const known = new Set(ids);
    return sorted.filter((item) => known.has(item.id));
  }, [view, ids]);

  return (
    <div ref={rootRef} className="dashboard-layout">
      {items.map((item) => {
        const rows = Math.max(MIN_ROWS, rowsOf(item, heights));
        const state = gestureView?.id === item.id ? gestureView.kind : undefined;
        const style: CSSProperties | undefined = mounted
          ? ({ "--gx": item.x + 1, "--gy": item.y + 1, "--gw": item.w, "--gh": rows } as CSSProperties)
          : undefined;
        const label = labels[item.id] ?? item.id;
        return (
          <div
            key={item.id}
            data-dash-id={item.id}
            data-placed={mounted ? "true" : undefined}
            data-dash-state={state}
            className={`dashboard-widget dashboard-widget-${item.id}${sizes[item.id] ? ` dashboard-size-${sizes[item.id]}` : ""}`}
            style={style}
          >
            <div className="dash-content" data-dash-content={item.id}>
              {renderWidget(item.id)}
            </div>
            <button
              type="button"
              className="dash-handle dash-move-handle"
              aria-label={t("Move {widget}").replace("{widget}", label)}
              aria-describedby="dash-move-help"
              onPointerDown={(event) => startGesture(event, item.id, "move")}
              onKeyDown={(event) => onHandleKeyDown(event, item.id, "move")}
              onBlur={flushCommit}
            >
              <GripVertical className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="dash-handle dash-resize-handle"
              aria-label={t("Resize {widget}").replace("{widget}", label)}
              aria-describedby="dash-resize-help"
              onPointerDown={(event) => startGesture(event, item.id, "resize")}
              onKeyDown={(event) => onHandleKeyDown(event, item.id, "resize")}
              onDoubleClick={() => {
                const next = autoHeight(viewRef.current, item.id, bpRef.current, heightsRef.current);
                setDraft(next);
                draftRef.current = next;
                say(t("{widget} height set to automatic").replace("{widget}", label));
                flushCommit();
              }}
              onBlur={flushCommit}
            >
              <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3">
                <path d="M11 3 3 11M11 7.5 7.5 11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        );
      })}
      <div aria-live="polite" aria-atomic="true" className="sr-only">{announce}</div>
      <p id="dash-move-help" className="sr-only">{t("Use the arrow keys to move this widget. Press Escape to cancel.")}</p>
      <p id="dash-resize-help" className="sr-only">{t("Use the arrow keys to resize this widget. Press Enter to reset its height to automatic.")}</p>
    </div>
  );
}
