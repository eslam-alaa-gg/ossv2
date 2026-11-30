// Focused unit tests for the Part 3 focus timer style helpers (pure math only).
// Usage: node tests/focus-timer-style-helpers.mjs
// These helpers feed every registered face from the shared engine snapshot;
// they must never crash on malformed input and must stay within 0..1.
import assert from "node:assert/strict";
import { parseTimeParts, shadowDigitFills, dotTimerLitCount, DOT_TIMER_DOTS, hourglassSandElapsed } from "../src/components/focus-timer-styles/timer-style-math.ts";

let passed = 0;
const results = [];
async function test(name, fn) {
  try { await fn(); passed++; results.push(`  ✓ ${name}`); } catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); process.exitCode = 1; }
}

const inUnit = (value) => assert.ok(value >= 0 && value <= 1, `expected 0..1, got ${value}`);

console.log("Focus timer style helper tests");

await test("parseTimeParts understands every engine clock format", () => {
  assert.deepEqual(parseTimeParts("25:00"), { days: 0, hours: 0, minutes: 25, seconds: 0 });
  assert.deepEqual(parseTimeParts("1:05:30"), { days: 0, hours: 1, minutes: 5, seconds: 30 });
  assert.deepEqual(parseTimeParts("2d 05:30:10"), { days: 2, hours: 5, minutes: 30, seconds: 10 });
});

await test("parseTimeParts degrades malformed input to zeros instead of crashing", () => {
  assert.deepEqual(parseTimeParts(""), { days: 0, hours: 0, minutes: 0, seconds: 0 });
  assert.deepEqual(parseTimeParts("not-a-clock"), { days: 0, hours: 0, minutes: 0, seconds: 0 });
  assert.deepEqual(parseTimeParts("9:XX"), { days: 0, hours: 0, minutes: 9, seconds: 0 });
});

await test("shadow digits fills sweep per unit on countdown sessions", () => {
  // 25-minute session at 40% with 12:30 remaining (25:00 start).
  const fills = shadowDigitFills({ days: 0, hours: 0, minutes: 12, seconds: 30 }, 50, false);
  inUnit(fills.hoursFill);
  inUnit(fills.minutesFill);
  inUnit(fills.secondsFill);
  assert.equal(fills.minutesFill, 0.5, "minutes card tracks whole-session percent");
  assert.equal(fills.secondsFill, 0.5, "seconds card sweeps the current minute");
  assert.equal(fills.hoursFill, 0, "hours card stays empty before hour territory");
});

await test("shadow digits fills switch to unit cycles on stopwatch sessions", () => {
  const fills = shadowDigitFills({ days: 0, hours: 1, minutes: 30, seconds: 15 }, 0, true);
  assert.equal(fills.minutesFill, 0.5, "stopwatch minutes card sweeps within the hour");
  assert.equal(fills.secondsFill, 0.25, "stopwatch seconds card sweeps within the minute");
  assert.equal(fills.hoursFill, 1 / 24, "stopwatch hours card sweeps within the day");
});

await test("dot ring stays fully lit for a fresh countdown and drains to the last dots", () => {
  const full = dotTimerLitCount({ days: 0, hours: 0, minutes: 25, seconds: 0 }, 0, false);
  assert.equal(full, DOT_TIMER_DOTS, "a fresh session lights every dot");
  // 10 seconds left of a 2-minute session ≈ 91.7% elapsed → 2 dots, like the reference.
  const nearEnd = dotTimerLitCount({ days: 0, hours: 0, minutes: 0, seconds: 10 }, (110 / 120) * 100, false);
  assert.equal(nearEnd, 2, "the final stretch keeps only the two head dots lit");
  const done = dotTimerLitCount({ days: 0, hours: 0, minutes: 0, seconds: 0 }, 100, false);
  assert.equal(done, 0, "completion extinguishes the ring");
});

await test("dot ring sweeps per minute on stopwatch sessions", () => {
  assert.equal(dotTimerLitCount({ days: 0, hours: 0, minutes: 0, seconds: 30 }, 0, true), DOT_TIMER_DOTS / 2);
  assert.equal(dotTimerLitCount({ days: 0, hours: 0, minutes: 0, seconds: 0 }, 0, true), 0, "the window is empty exactly at the minute boundary and refills as seconds accumulate");
});

await test("hourglass sand maps engine progress and keeps stopwatch cycles alive", () => {
  assert.equal(hourglassSandElapsed({ days: 0, hours: 0, minutes: 12, seconds: 30 }, 50, false), 0.5);
  assert.equal(hourglassSandElapsed({ days: 0, hours: 0, minutes: 0, seconds: 0 }, 0, false), 0, "fresh session keeps sand on top");
  assert.equal(hourglassSandElapsed({ days: 0, hours: 0, minutes: 0, seconds: 0 }, 100, false), 1, "completion empties the top chamber");
  assert.equal(hourglassSandElapsed({ days: 0, hours: 0, minutes: 0, seconds: 15 }, 0, true), 0.25, "stopwatch cycles a one-minute glass");
});

console.log(results.join("\n"));
console.log(`\n${passed}/${results.length} helper tests passed`);
