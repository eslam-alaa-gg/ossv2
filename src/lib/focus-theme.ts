/**
 * Focus Room themes are intentionally independent from the site-wide Theme Studio.
 * Keep this palette local to Focus so changing global presets cannot alter Focus UI.
 */
export type FocusThemePreset = {
  id: "midnight" | "ocean" | "forest" | "rose" | "sunrise" | "mono" | "aurora" | "ember" | "glacier" | "amethyst";
  name: string;
  accent: string;
  d: { bg: string };
};

export const FOCUS_THEME_PRESETS: readonly FocusThemePreset[] = [
  { id: "midnight", name: "Midnight", accent: "#a899ff", d: { bg: "#090914" } },
  { id: "ocean", name: "Ocean", accent: "#55c5f2", d: { bg: "#06131c" } },
  { id: "forest", name: "Forest", accent: "#69d7a4", d: { bg: "#07150f" } },
  { id: "rose", name: "Rose", accent: "#f09bc7", d: { bg: "#180a14" } },
  { id: "sunrise", name: "Sunrise", accent: "#ffb66e", d: { bg: "#1a1009" } },
  { id: "mono", name: "Monochrome", accent: "#c4c7d8", d: { bg: "#0e0f14" } },
  { id: "aurora", name: "Aurora", accent: "#62e5c2", d: { bg: "#061512" } },
  { id: "ember", name: "Ember", accent: "#ff8d70", d: { bg: "#190b0a" } },
  { id: "glacier", name: "Glacier", accent: "#83dcf2", d: { bg: "#07141c" } },
  { id: "amethyst", name: "Amethyst", accent: "#d0a2ff", d: { bg: "#130a1d" } },
];
