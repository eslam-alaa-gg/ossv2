/**
 * Shared, pure configuration and formatting helpers for the Focus Zone.
 * Keep timer values and wallpaper metadata in one place so UI components
 * can consume them without duplicating domain rules.
 */

export type Mode = "focus" | "short_break" | "long_break" | "custom" | "stopwatch";
export type SessionKind = "focus" | "break" | "stopwatch";
export type FocusWallpaper = "none";
export type TimerStyle =
  | "ring" | "digital" | "minimal" | "bar"
  | "growing-tree" | "session-blocks" | "morph" | "origami" | "particle-flow"
  | "journey-timer" | "geometric-timer" | "candle-time" | "hourglass" | "dot-matrix"
  | "editorial-clock" | "timeline" | "capsule-flow" | "radial-clock" | "split-flip"
  | "digital-classic" | "flip-clock";

export const TIMER_STYLES: { value: TimerStyle; label: string }[] = [
  { value: "ring", label: "Ring" },
  { value: "digital", label: "Digital" },
  { value: "minimal", label: "Minimal" },
  { value: "bar", label: "Progress bar" },
  { value: "growing-tree", label: "Growing Tree" },
  { value: "session-blocks", label: "Session Blocks" },
  { value: "morph", label: "Morph" },
  { value: "origami", label: "Origami" },
  { value: "particle-flow", label: "Particle Flow" },
  { value: "journey-timer", label: "Journey Timer" },
  { value: "geometric-timer", label: "Geometric Timer" },
  { value: "candle-time", label: "Candle Time" },
  { value: "hourglass", label: "Hourglass" },
  { value: "dot-matrix", label: "Dot Matrix" },
  { value: "editorial-clock", label: "Editorial Clock" },
  { value: "timeline", label: "Timeline" },
  { value: "capsule-flow", label: "Capsule Flow" },
  { value: "radial-clock", label: "Radial Clock" },
  { value: "split-flip", label: "Split Flip" },
  { value: "digital-classic", label: "Digital Classic" },
  { value: "flip-clock", label: "Flip Clock" },
];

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
