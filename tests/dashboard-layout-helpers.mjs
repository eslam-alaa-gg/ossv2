// Unit tests for the pure Dashboard layout helpers (sizing, limits, reorder math, prefs sanitising).
// Usage: npx tsx tests/dashboard-layout-helpers.mjs   (tsx resolves the extensionless TS imports used by prefs.ts)
import assert from "node:assert/strict";
import {
  allowedSizes, clampCols, clampHeight, colsForSize, colsFromDisplayed, colsFromWidth, displayedCols,
  insertBefore, moveKey, sizeForCols, spanForHeight, stepKey, normalizeOrder, widgetLimits, HEIGHT_STEP, MIN_HEIGHT,
} from "../src/lib/dashboard-layout.ts";
import { DEFAULT_PREFS, parsePrefs, WIDGETS } from "../src/lib/prefs.ts";

let passed = 0;
const results = [];
function test(name, fn) {
  try { fn(); passed++; results.push(`  ✓ ${name}`); } catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); process.exitCode = 1; }
}
console.log("Dashboard layout helper tests");

test("presets map to 1/2/3/4 columns and back; unknown presets fall back to Medium", () => {
  assert.deepEqual(["compact", "standard", "large", "wide"].map(colsForSize), [1, 2, 3, 4]);
  assert.deepEqual([1, 2, 3, 4].map(sizeForCols), ["compact", "standard", "large", "wide"]);
  assert.equal(colsForSize(undefined), 2);
  assert.equal(colsForSize("nope"), 2);
});
test("every widget has sane limits and the music widget keeps a 2-column minimum", () => {
  for (const k of WIDGETS) { const l = widgetLimits(k); assert.ok(l.minCols >= 1 && l.maxCols <= 4 && l.minHeight >= MIN_HEIGHT && l.maxHeight > l.minHeight, k); assert.ok(allowedSizes(k).length >= 2, k); }
  assert.equal(clampCols("music", 1), 2);
  assert.equal(clampCols("progress", 9), 4);
  assert.equal(clampCols("progress", NaN), 1);
  assert.deepEqual(allowedSizes("music"), ["standard", "large", "wide"]);
});
test("tablet shows 1 or 2 columns, mobile 1, and tablet resizes never destroy the saved desktop width", () => {
  assert.deepEqual([1, 2, 3, 4].map((c) => displayedCols(c, "tablet")), [1, 2, 2, 2]);
  assert.deepEqual([1, 2, 3, 4].map((c) => displayedCols(c, "mobile")), [1, 1, 1, 1]);
  assert.equal(colsFromDisplayed(2, 4, "tablet"), 4); // dragging to a full-width tablet span keeps "wide"
  assert.equal(colsFromDisplayed(2, 1, "tablet"), 2);
  assert.equal(colsFromDisplayed(1, 4, "tablet"), 1);
  assert.equal(colsFromDisplayed(1, 3, "mobile"), 3);
});
test("height clamps, snaps to the step and respects per-widget bounds", () => {
  assert.equal(clampHeight("progress", 10), MIN_HEIGHT);
  assert.equal(clampHeight("progress", 5000), widgetLimits("progress").maxHeight);
  assert.equal(clampHeight("progress", 211) % HEIGHT_STEP, 0);
  assert.ok(clampHeight("music", 100) >= 200);
});
test("grid spans include the gap and never drop below one row", () => {
  assert.equal(spanForHeight(0), 3); // (0+12)/4
  assert.equal(spanForHeight(100), 28);
  assert.ok(spanForHeight(-50) >= 1);
});
test("pointer width snaps to whole columns", () => {
  assert.equal(colsFromWidth(200, 200), 1);
  assert.equal(colsFromWidth(412, 200), 2);
  assert.equal(colsFromWidth(1, 200), 1);
});
test("moveKey reorders before/after a target, is a no-op for identical results and unknown keys", () => {
  const o = ["a", "b", "c", "d"];
  assert.deepEqual(moveKey(o, "a", "c", false), ["b", "c", "a", "d"]);
  assert.deepEqual(moveKey(o, "d", "b", true), ["a", "d", "b", "c"]);
  assert.equal(moveKey(o, "b", "a", false), o); // already after a → same array identity (no state churn)
  assert.equal(moveKey(o, "a", "a", true), o);
  assert.equal(moveKey(o, "zzz", "a", true), o);
});
test("stepKey skips hidden widgets", () => {
  const o = ["a", "b", "c", "d"];
  assert.deepEqual(stepKey(o, ["a", "c", "d"], "a", 1), ["b", "c", "a", "d"]);
  assert.equal(stepKey(o, ["a", "c"], "a", -1), o);
});
test("insertBefore uses a direction-aware diagonal split", () => {
  const r = { left: 100, top: 100, width: 200, height: 100 };
  assert.equal(insertBefore(110, 110, r, false), true);
  assert.equal(insertBefore(290, 190, r, false), false);
  assert.notEqual(insertBefore(120, 150, r, false), insertBefore(120, 150, r, true)); // RTL mirrors the horizontal half
});
test("parsePrefs: legacy dashboard data (no heights, old presets) loads unchanged", () => {
  const p = parsePrefs({ dashboard: { widgets: { music: false }, order: ["music", "progress"], sizes: { progress: "wide" }, musicSource: "audius" } });
  assert.equal(p.dashboard.sizes.progress, "wide");
  assert.equal(p.dashboard.widgets.music, false);
  assert.equal(p.dashboard.musicSource, "audius");
  assert.deepEqual(p.dashboard.heights, {});
  assert.deepEqual(p.dashboard.order.slice(0, 2), ["music", "progress"]);
  assert.equal(new Set(p.dashboard.order).size, WIDGETS.length);
});
test("parsePrefs: invalid heights are dropped without losing the rest of the saved layout", () => {
  const p = parsePrefs({ dashboard: { widgets: {}, order: [], sizes: { habits: "large" }, heights: { habits: 320, ghost: 300, streak: -5, focus: "tall", weekly: 99999, progress: 250.5 }, musicSource: "spotify" } });
  assert.deepEqual(p.dashboard.heights, { habits: 320 });
  assert.equal(p.dashboard.sizes.habits, "large");
});
test("parsePrefs: garbage dashboard data falls back to the defaults", () => {
  assert.deepEqual(parsePrefs({ dashboard: "nope" }).dashboard, DEFAULT_PREFS.dashboard);
  assert.deepEqual(parsePrefs(null).dashboard, DEFAULT_PREFS.dashboard);
  assert.equal(parsePrefs({ dashboard: { sizes: { progress: "huge" } } }).dashboard.sizes.progress, "standard");
});
test("normalizeOrder: missing, unknown, duplicate and non-string ids all resolve to every widget exactly once", () => {
  const known = ["a", "b", "c", "d"];
  assert.deepEqual(normalizeOrder(["c", "a"], known), ["c", "a", "b", "d"]); // older layout missing widgets
  assert.deepEqual(normalizeOrder(["x", "b", "old", "a"], known), ["b", "a", "c", "d"]); // obsolete ids dropped
  assert.deepEqual(normalizeOrder(["a", "a", "b", "b", "a"], known), ["a", "b", "c", "d"]); // duplicates
  assert.deepEqual(normalizeOrder([1, null, {}, "d"], known), ["d", "a", "b", "c"]);
  assert.deepEqual(normalizeOrder("nope", known), known);
  assert.deepEqual(normalizeOrder(undefined, known), known);
});
test("parsePrefs order: disabled widgets keep their slot; every enabled widget appears exactly once", () => {
  const p = parsePrefs({ dashboard: { widgets: { habits: false, music: false }, order: ["weekly", "weekly", "ghost", "habits"], sizes: {}, musicSource: "spotify" } });
  const o = p.dashboard.order;
  assert.equal(new Set(o).size, o.length);
  assert.equal(o.length, WIDGETS.length);
  for (const k of WIDGETS) if (p.dashboard.widgets[k] !== false) assert.equal(o.filter((x) => x === k).length, 1, k);
  assert.deepEqual(o.slice(0, 2), ["weekly", "habits"]);
});
console.log(results.join("\n"));
console.log(`${passed}/${results.length} passed`);
