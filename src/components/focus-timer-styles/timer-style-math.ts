/**
 * Pure, framework-free math shared by the Part 3 focus timer faces.
 *
 * Every helper derives from the shared engine snapshot (formatted clock text,
 * clamped 0-100 session progress, stopwatch flag) — faces never read or own
 * timer state themselves. Keep this file free of React and CSS so it can be
 * unit-tested directly with Node's native TypeScript stripping.
 */

export type TimeParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

/**
 * Parse the engine's formatted clock text ("MM:SS", "HH:MM:SS" or
 * "Xd HH:MM:SS") into numeric parts. Malformed input degrades to zeros so a
 * face can never crash on an unexpected string.
 */
export function parseTimeParts(time: string): TimeParts {
  const tokens = (time ?? "").trim().split(/\s+/);
  const clock = tokens.pop() ?? "";
  const parts = clock.split(":").map((chunk) => {
    const value = Number.parseInt(chunk, 10);
    return Number.isFinite(value) ? value : 0;
  });
  const dayChunk = /^(\d+)d$/.exec(tokens[0] ?? "");
  const days = dayChunk ? Number.parseInt(dayChunk[1], 10) : 0;
  while (parts.length < 3) parts.unshift(0);
  const [hours, minutes, seconds] = parts.slice(-3).map((value) => Math.max(0, Math.min(99, value)));
  return { days, hours, minutes, seconds };
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/**
 * Per-unit fill fractions (0..1) for the Shadow Digits cards.
 *
 * Countdown sessions fill by real progress: the seconds card sweeps once per
 * minute, the minutes card tracks whole-session progress (the engine's
 * percent), and the hours card sweeps once per hour once the session reaches
 * hour territory. Stopwatch sessions have no planned end (percent is 0), so
 * each card sweeps within its own unit cycle instead — still honest, just
 * cyclical.
 */
export function shadowDigitFills(parts: TimeParts, percent: number, countUp: boolean): {
  hoursFill: number;
  minutesFill: number;
  secondsFill: number;
} {
  if (countUp) {
    return {
      hoursFill: clamp01((parts.hours % 24) / 24),
      minutesFill: clamp01(parts.minutes / 60),
      secondsFill: clamp01(parts.seconds / 60),
    };
  }
  const reachesHours = parts.days > 0 || parts.hours > 0 || parts.minutes >= 60;
  return {
    hoursFill: reachesHours ? clamp01((60 - parts.minutes) / 60) : 0,
    minutesFill: clamp01(percent / 100),
    secondsFill: clamp01((60 - parts.seconds) / 60),
  };
}

/** Exact dot count on the Dot Timer ring. */
export const DOT_TIMER_DOTS = 24;

/**
 * Lit-dot count for the Dot Timer ring (0..DOT_TIMER_DOTS).
 *
 * Countdown sessions drain the ring with remaining time: at the start every
 * dot is lit and the lit frontier recedes one dot at a time until the last
 * moments, where only a couple of dots remain — matching the reference
 * screenshot. Stopwatch sessions sweep a lit window once per minute.
 */
export function dotTimerLitCount(parts: TimeParts, percent: number, countUp: boolean): number {
  const fraction = countUp
    ? clamp01(parts.seconds / 60)
    : clamp01(1 - percent / 100);
  if (fraction >= 1) return DOT_TIMER_DOTS;
  if (fraction <= 0) return 0;
  return Math.max(1, Math.round(fraction * DOT_TIMER_DOTS));
}

/**
 * Hourglass sand split (0..1): the fraction of sand that has already fallen
 * to the lower chamber. Countdown sessions map directly to engine progress;
 * stopwatch sessions cycle a one-minute glass so the sand stays alive without
 * pretending the stopwatch has a duration.
 */
export function hourglassSandElapsed(parts: TimeParts, percent: number, countUp: boolean): number {
  if (countUp) return clamp01(parts.seconds / 60);
  return clamp01(percent / 100);
}

/** Stable HH/MM/SS groups for the split-tile face. Days remain explicit. */
export function splitClockParts(time: string): { days: number; hours: string; minutes: string; seconds: string } {
  const parts = parseTimeParts(time);
  return {
    days: parts.days,
    hours: String(parts.hours).padStart(2, "0"),
    minutes: String(parts.minutes).padStart(2, "0"),
    seconds: String(parts.seconds).padStart(2, "0"),
  };
}

/** Countdown follows real session progress; Stopwatch cycles within a minute. */
export function timerSectorProgress(parts: TimeParts, percent: number, countUp: boolean): number {
  return clamp01(countUp ? parts.seconds / 60 : percent / 100);
}

/** Completed timeline bars are derived only from persisted session durations. */
export function timerSessionProgress(actualSeconds: number, plannedSeconds: number): number {
  if (!Number.isFinite(actualSeconds) || !Number.isFinite(plannedSeconds) || plannedSeconds <= 0) return 0;
  return clamp01(actualSeconds / plannedSeconds);
}
