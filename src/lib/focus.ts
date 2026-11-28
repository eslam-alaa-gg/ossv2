/**
 * Shared, pure configuration and formatting helpers for the Focus Zone.
 * Keep timer values and wallpaper metadata in one place so UI components
 * can consume them without duplicating domain rules.
 */

export type Mode = "focus" | "short_break" | "long_break" | "custom" | "stopwatch";
export type SessionKind = "focus" | "break" | "stopwatch";
export type WallpaperScene = "aurora" | "forest" | "ocean" | "rain" | "sunset" | "cosmos";
export type FocusWallpaper = "none" | WallpaperScene;
export type TimerStyle = "ring" | "digital" | "minimal" | "bar" | "orbit";

export const MODES: { value: Mode; label: string; min: number }[] = [
  { value: "focus", label: "Focus", min: 25 },
  { value: "short_break", label: "Short Break", min: 5 },
  { value: "long_break", label: "Long Break", min: 15 },
  { value: "custom", label: "Custom Focus", min: 30 },
  { value: "stopwatch", label: "Stopwatch", min: 0 },
];

export const FOCUS_PRESETS = [25, 50, 120];
export const BREAK_PRESETS = [5, 10, 15, 20];
export const MAX_SESSION_MINUTES = 10080;
export const MAX_SESSION_SECONDS = MAX_SESSION_MINUTES * 60;

export const WALLPAPERS: { id: WallpaperScene; label: string; hint: string }[] = [
  { id: "aurora", label: "Aurora Drift", hint: "Soft northern lights over quiet mountains" },
  { id: "forest", label: "Misty Forest", hint: "Slow-moving forest mist and filtered light" },
  { id: "ocean", label: "Ocean Calm", hint: "Gentle waves under a fading sky" },
  { id: "rain", label: "Rainy Night", hint: "Soft rainfall over a quiet city" },
  { id: "sunset", label: "Golden Dusk", hint: "Slow clouds and a warm horizon" },
  { id: "cosmos", label: "Deep Space", hint: "Drifting stars and a distant planet" },
];

export const mmss = (s: number) => {
  const totalMinutes = Math.max(0, Math.floor(s / 60));
  const seconds = String(Math.max(0, s % 60)).padStart(2, "0");
  if (totalMinutes >= 1440) {
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;
    return `${days}d ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }
  return `${String(totalMinutes).padStart(2, "0")}:${seconds}`;
};
