// Focused unit tests for the dashboard grid layout engine (pure functions).
// Usage: node tests/dashboard-grid-helpers.mjs
// These helpers guarantee the dashboard contract: every enabled widget
// (including `streak`) appears in the normalized layout exactly once, no
// matter what a legacy or partially-saved preference contains.
import assert from "node:assert/strict";
import {
  DASH_COLS, MAX_ROWS, MIN_ROWS,
  bpForWidth, completeLayout, defaultWidth, dragTo, dedupeLayout, normalizeStoredLayouts,
  resizeItem, rowsForHeight, settle, swapItem, withPresetWidth,
} from "../src/lib/dashboard-grid.ts";

let passed = 0;
const results = [];
async function test(name, fn) {
  try { await fn(); passed++; results.push(`  ✓ ${name}`); } catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); process.exitCode = 1; }
}

const WIDGETS = ["progress", "streak", "focus", "challenge", "habits", "reminders", "weekly", "achievements", "music"];
const sizes = Object.fromEntries(WIDGETS.map((w) => [w, "standard"]));
const idsOf = (items) => items.map((item) => item.id);
const noOverlap = (items, heights) => {
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      const ah = a.h ?? (heights?.[a.id] ?? 20), bh = b.h ?? (heights?.[b.id] ?? 20);
      const hit = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + bh && b.y < a.y + ah;
      assert.ok(!hit, `overlap between ${a.id} and ${b.id}`);
    }
  }
};
const inBounds = (items, bp) => {
  const cols = DASH_COLS[bp];
  for (const item of items) {
    assert.ok(item.x >= 0 && item.y >= 0, `${item.id} out of bounds`);
    assert.ok(item.w >= 1 && item.x + item.w <= cols, `${item.id} exceeds ${cols} columns`);
  }
};

console.log("Dashboard grid helper tests");

await test("a stored layout missing `streak` is completed with it exactly once (regression)", () => {
  const stored = WIDGETS.filter((w) => w !== "streak").map((id, index) => ({ id, x: 0, y: index * 20, w: 2, h: null }));
  const layout = completeLayout({ ids: WIDGETS, stored, sizes, bp: "lg" });
  const streaks = layout.filter((item) => item.id === "streak");
  assert.equal(streaks.length, 1, "streak must appear exactly once");
  assert.equal(layout.length, WIDGETS.length, "every enabled widget present");
  assert.deepEqual(layout.map((i) => i.id).sort(), [...WIDGETS].sort());
  noOverlap(layout);
  inBounds(layout, "lg");
});

await test("unknown or obsolete widget ids are dropped and never resurrected", () => {
  const stored = [
    { id: "weather", x: 0, y: 0, w: 2, h: null },
    { id: "progress", x: 0, y: 0, w: 2, h: null },
  ];
  const layout = completeLayout({ ids: WIDGETS, stored, sizes, bp: "lg" });
  assert.ok(!layout.some((item) => item.id === "weather"), "obsolete id dropped");
  assert.equal(layout.length, WIDGETS.length);
  noOverlap(layout);
});

await test("duplicate ids in stored layout collapse to one entry", () => {
  const stored = [
    { id: "streak", x: 0, y: 0, w: 1, h: null },
    { id: "streak", x: 2, y: 6, w: 2, h: null },
    { id: "focus", x: 0, y: 12, w: 2, h: null },
  ];
  const layout = completeLayout({ ids: WIDGETS, stored, sizes, bp: "lg" });
  assert.equal(layout.filter((item) => item.id === "streak").length, 1);
  noOverlap(layout);
});

await test("disabled widgets are excluded from the completed layout", () => {
  const enabled = WIDGETS.filter((w) => w !== "music");
  const stored = WIDGETS.map((id, index) => ({ id, x: 0, y: index * 20, w: 2, h: null }));
  const layout = completeLayout({ ids: enabled, stored, sizes, bp: "lg" });
  assert.ok(!layout.some((item) => item.id === "music"), "disabled widget excluded");
  assert.equal(layout.length, enabled.length);
});

await test("legacy prefs without layouts produce a full default layout", () => {
  const layout = completeLayout({ ids: WIDGETS, stored: undefined, sizes, bp: "lg" });
  assert.deepEqual(layout.map((i) => i.id).sort(), [...WIDGETS].sort());
  inBounds(layout, "lg");
  noOverlap(layout);
  assert.equal(layout.find((i) => i.id === "progress").w, 2, "standard preset spans 2 columns on lg");
});

await test("default widths mirror the size presets per breakpoint (4 columns at lg)", () => {
  assert.equal(defaultWidth("wide", "lg"), 4);
  assert.equal(defaultWidth("standard", "lg"), 2);
  assert.equal(defaultWidth("compact", "lg"), 1);
  assert.equal(defaultWidth("wide", "md"), 2);
  assert.equal(defaultWidth("compact", "md"), 1);
  assert.equal(defaultWidth("wide", "sm"), 1);
});

await test("breakpoints resolve 1440px to lg (4 columns) and match the CSS media queries", () => {
  assert.equal(bpForWidth(1440), "lg");
  assert.equal(bpForWidth(1200), "lg");
  assert.equal(bpForWidth(1199), "md");
  assert.equal(bpForWidth(768), "md");
  assert.equal(bpForWidth(767), "sm");
  assert.equal(DASH_COLS.lg, 4);
  assert.equal(DASH_COLS.md, 2);
  assert.equal(DASH_COLS.sm, 1);
});

await test("sm layouts collapse to a single full-width column", () => {
  const stored = [{ id: "progress", x: 3, y: 5, w: 4, h: null }];
  const layout = completeLayout({ ids: WIDGETS, stored, sizes, bp: "sm" });
  inBounds(layout, "sm");
  for (const item of layout) assert.equal(item.w, 1, "sm width is 1");
  noOverlap(layout);
});

await test("settling compacts holes: removing a widget lifts the ones below", () => {
  const before = [
    { id: "a", x: 0, y: 0, w: 2, h: 10 },
    { id: "b", x: 0, y: 40, w: 2, h: 10 },
    { id: "c", x: 0, y: 80, w: 2, h: 10 },
  ];
  const after = settle(before.filter((item) => item.id !== "a"), "lg");
  assert.equal(after.find((item) => item.id === "b").y, 0, "b lifted into the freed space");
  assert.equal(after.find((item) => item.id === "c").y, 10, "c lifted behind b");
});

await test("swapItem moves within the grid, never overlaps and no-ops at edges", () => {
  const base = completeLayout({ ids: WIDGETS, stored: undefined, sizes, bp: "lg" });
  const down = swapItem(base, "progress", "down", "lg");
  noOverlap(down); inBounds(down, "lg");
  assert.notEqual(down.find((i) => i.id === "progress").y, base.find((i) => i.id === "progress").y, "swap down changes the row");
  const up = swapItem(down, "progress", "up", "lg");
  assert.deepEqual(up.find((i) => i.id === "progress"), base.find((i) => i.id === "progress"), "swap up restores the original spot");
  const right = swapItem(base, "progress", "right", "lg");
  noOverlap(right); inBounds(right, "lg");
  const last = [...base].sort((a, b) => a.y - b.y || a.x - b.x).at(-1);
  assert.equal(swapItem(base, last.id, "down", "lg"), base, "swap down at the end is a no-op");
  const leftmost = [...base].sort((a, b) => a.x - b.x)[0];
  assert.equal(swapItem(base, leftmost.id, "left", "lg"), base, "swap left at the row edge is a no-op");
});

await test("resizeItem clamps width to the row and height to sane bounds", () => {
  const base = completeLayout({ ids: WIDGETS, stored: undefined, sizes, bp: "lg" });
  const grown = resizeItem(base, "progress", 99, 0, "lg");
  assert.equal(grown.find((item) => item.id === "progress").w, DASH_COLS.lg, "width clamped to full row");
  const shrunk = resizeItem(base, "progress", -99, 0, "lg");
  assert.equal(shrunk.find((item) => item.id === "progress").w, 1, "width clamped to one column");
  const tall = resizeItem(base, "focus", 0, 999, "lg");
  assert.ok(tall.find((item) => item.id === "focus").h <= MAX_ROWS, "height clamped to MAX_ROWS");
  noOverlap(grown);
  noOverlap(shrunk);
  inBounds(grown, "lg");
  inBounds(shrunk, "lg");
});

await test("dragTo pins the dragged widget and reflows neighbours around it", () => {
  const base = completeLayout({ ids: WIDGETS, stored: undefined, sizes, bp: "lg" });
  const dragged = dragTo(base, "music", 2, 30, "lg");
  const music = dragged.find((item) => item.id === "music");
  assert.equal(music.x, 2);
  assert.equal(music.y, 30, "dragged widget stays at pointer cell during preview");
  noOverlap(dragged);
  inBounds(dragged, "lg");
});

await test("withPresetWidth applies the preset and repacks", () => {
  const stored = [{ id: "progress", x: 0, y: 0, w: 1, h: 10 }];
  const next = withPresetWidth({ lg: stored }, "progress", "wide", "lg");
  assert.equal(next.lg.find((item) => item.id === "progress").w, 4);
  inBounds(next.lg, "lg");
});

await test("normalizeStoredLayouts sanitizes junk, unknown ids and duplicates for prefs", () => {
  const normalized = normalizeStoredLayouts(
    {
      lg: [
        "junk-string",
        null,
        { id: "removed-widget", x: 0, y: 0, w: 4, h: null },
        { id: "streak", x: 0, y: 0, w: 4, h: null },
        { id: "streak", x: 0, y: 9, w: 2, h: null },
        { id: "focus", x: 7, y: -3, w: 99, h: "bad" },
      ],
      md: "not-an-array",
    },
    WIDGETS,
  );
  assert.equal(normalized.lg.filter((item) => item.id === "streak").length, 1, "deduped");
  assert.ok(!normalized.lg.some((item) => item.id === "removed-widget"), "unknown dropped");
  const focus = normalized.lg.find((item) => item.id === "focus");
  assert.ok(focus && focus.x + focus.w <= DASH_COLS.lg && focus.y >= 0, "clamped in-bounds");
  assert.equal(normalized.md, undefined, "invalid bp array dropped");
});

await test("rowsForHeight converts pixel heights to covering row spans", () => {
  assert.equal(rowsForHeight(88), 5, "88px content + gap fits 5 rows of 20px pitch");
  assert.equal(rowsForHeight(0), MIN_ROWS);
  assert.equal(rowsForHeight(100000), MAX_ROWS);
  assert.equal(rowsForHeight(Number.NaN), MIN_ROWS);
});

await test("completing a layout twice is stable (no drift across renders)", () => {
  const stored = WIDGETS.map((id, index) => ({ id, x: (index * 2) % 4, y: index * 7, w: 2, h: null }));
  const once = completeLayout({ ids: WIDGETS, stored, sizes, bp: "lg" });
  const twice = completeLayout({ ids: WIDGETS, stored: once, sizes, bp: "lg" });
  assert.deepEqual(once, twice, "idempotent normalization");
});

await test("dedupeLayout keeps first occurrence and preserves order", () => {
  const kept = dedupeLayout(
    [{ id: "focus", x: 0, y: 0, w: 2, h: null }, { id: "streak", x: 0, y: 5, w: 2, h: null }, { id: "focus", x: 2, y: 0, w: 2, h: null }],
    ["focus", "streak"],
    "lg",
  );
  assert.deepEqual(idsOf(kept), ["focus", "streak"]);
});

console.log(results.join("\n"));
console.log(`\n${passed} passed, ${results.length - passed} failed.`);
