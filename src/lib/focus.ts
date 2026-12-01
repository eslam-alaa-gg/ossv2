/**
 * Shared, pure configuration and formatting helpers for the Focus Zone.
 * Keep timer values and wallpaper metadata in one place so UI components
 * can consume them without duplicating domain rules.
 */

export type Mode = "focus" | "short_break" | "long_break" | "custom" | "stopwatch";
export type SessionKind = "focus" | "break" | "stopwatch";
export type FocusWallpaper = "none";

/**
 * Timer style registry — exactly fourteen styles.
 *
 * Slots 1–4 carry the real Part 3 designs (Hourglass, Shadow Digits, Dot
 * Timer, Mono Digital); slots 5–9 remain the existing styles. Slots 10–14
 * add the five reference-led designs without changing the existing selector.
 * The `value` IDs are persisted per user and validated against this array, so
 * it is the single source of truth for what is selectable. If an ID is ever
 * renamed, extend the legacy migration map in src/lib/prefs.ts so saved user
 * preferences keep resolving.
 */
export const TIMER_STYLES = [
  { value: "focus-style-1", label: "Hourglass" },
  { value: "focus-style-2", label: "Shadow Digits" },
  { value: "focus-style-3", label: "Dot Timer" },
  { value: "focus-style-4", label: "Mono Digital" },
  { value: "focus-style-5", label: "Precision" },
  { value: "focus-style-6", label: "Editorial" },
  { value: "focus-style-7", label: "Matrix" },
  { value: "focus-style-8", label: "Holographic" },
  { value: "focus-style-9", label: "Style 9" },
  { value: "focus-style-10", label: "Rose Pomodoro" },
  { value: "focus-style-11", label: "Chunky Espresso" },
  { value: "focus-style-12", label: "Sunset Sector Dial" },
  { value: "focus-style-13", label: "Split Tile Clock" },
  { value: "focus-style-14", label: "Session Timeline" },
] as const;

export type TimerStyle = typeof TIMER_STYLES[number]["value"];

export const TIMER_STYLE_IDS = TIMER_STYLES.map((style) => style.value) as TimerStyle[];
export const DEFAULT_TIMER_STYLE: TimerStyle = "focus-style-1";

/** Style IDs removed in the Part 2 replacement; kept only to migrate saved preferences. */
export const REMOVED_TIMER_STYLE_IDS = [
  "growing-tree", "session-blocks", "morph", "origami", "particle-flow", "journey-timer",
  "geometric-timer", "candle-time", "hourglass", "dot-matrix", "editorial-clock", "timeline",
  "capsule-flow", "radial-clock", "split-flip", "digital-classic", "flip-clock",
  "ring", "digital", "minimal", "bar",
] as const;

export const MODES: { value: Mode; label: string; min: number }[] = [
  { value: "focus", label: "Focus", min: 25 },
  { value: "short_break", label: "Short Break", min: 5 },
  { value: "long_break", label: "Long Break", min: 15 },
  { value: "custom", label: "Custom Focus", min: 30 },
  { value: "stopwatch", label: "Stopwatch", min: 0 },
];

export const FOCUS_PRESETS = [25, 50, 120];
export const BREAK_PRESETS = [5, 10, 15, 20];
export const MAX_SESSION_MINUTES = 1440;
export const MAX_SESSION_SECONDS = MAX_SESSION_MINUTES * 60;

export const formatFocusTimer = (s: number) => {
  const total = Math.max(0, Math.floor(s));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const clock = [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
  if (days > 0) return `${days}d ${clock}`;
  return hours > 0 ? clock : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};
