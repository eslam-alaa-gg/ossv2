"use client";

/**
 * Focus Timer display — presentation layer for the shared timer engine.
 *
 * The engine (session state, 250 ms tick, pause/resume/completion) lives in
 * src/app/(app)/focus/page.tsx and the server API; this file only turns the
 * shared engine snapshot into a visual face. Styles never own timers.
 *
 * REGISTRATION SYSTEM
 * -------------------
 * `TIMER_STYLE_RENDERERS` is the single exhaustive registry: one entry per
 * `TimerStyle` id (TypeScript enforces completeness and rejects duplicates via
 * the Record key). Each entry is independent — a face class plus a render
 * function that receives only shared engine state — so extending a visual in
 * a later part means adding exactly one registry entry plus its CSS face.
 *
 * Part 3 status: slots 1–4 render their real designs from
 * `./focus-timer-styles/` (Hourglass, Shadow Digits, Dot Timer, Mono
 * Digital). Slots 5–9 still render the shared placeholder face below and are
 * reserved for the remaining five designs.
 *
 * Engine contract every renderer receives:
 * - `time`     formatted clock text ("MM:SS", "HH:MM:SS" or "Xd HH:MM:SS")
 * - `label`    localized session-mode label
 * - `percent`  clamped 0–100 session progress (always 0 while `countUp`)
 * - `phase`    idle | running | paused
 * - `countUp`  true for stopwatch mode (elapsed shown, percent not meaningful)
 * - `running`  true only when phase === "running" and reduced motion is off
 */

import { memo, type ReactNode } from "react";
import type { TimerStyle } from "@/lib/focus";
import { cn } from "@/components/ui";
import { hourglassRenderer } from "./focus-timer-styles/hourglass-face";
import { shadowDigitsRenderer } from "./focus-timer-styles/shadow-digits-face";
import { dotTimerRenderer } from "./focus-timer-styles/dot-face";
import { monoDigitalRenderer } from "./focus-timer-styles/mono-digital-face";

type FocusTimerDisplayProps = {
  style: TimerStyle;
  time: string;
  label: string;
  percent: number;
  phase: "idle" | "running" | "paused";
  countUp?: boolean;
  reducedMotion?: boolean;
};

/** Shared, engine-owned state handed to every registered style renderer. */
export type TimerStyleRenderProps = {
  time: string;
  label: string;
  percent: number;
  phase: "idle" | "running" | "paused";
  countUp: boolean;
  running: boolean;
};

export type TimerStyleRenderer = {
  /** Face modifier class appended to `focus-timer-face` for style-scoped CSS. */
  face: string;
  render: (props: TimerStyleRenderProps) => ReactNode;
};

const clamp = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;

/**
 * Placeholder face shared by all nine provisional slots. It renders the same
 * engine state the final designs will consume (time, label, percent, phase)
 * so the engine, selector and persistence stay fully functional until the
 * nine visual designs land in Part 3.
 */
function PlaceholderFace({ time, label, percent, phase, countUp }: TimerStyleRenderProps) {
  return <>
    <p className="focus-timer-caption">{label}</p>
    <p role="timer" aria-live="off" dir="ltr" className="focus-timer-value tabular-nums whitespace-nowrap">{time}</p>
    <div className="focus-timer-rail" aria-hidden="true">
      <i style={{ transform: `scaleX(${countUp ? 0 : percent / 100})` }} />
    </div>
    <span className="focus-timer-progress-text">
      {phase === "running" ? "● " : phase === "paused" ? "Ⅱ " : "○ "}
      {countUp ? "ELAPSED" : `${Math.round(percent)}%`}
    </span>
  </>;
}

const PLACEHOLDER_FACE = "focus-face-placeholder";

function PrecisionFace({ time, label, percent, phase, countUp }: TimerStyleRenderProps) {
  return <>
    <p className="focus-timer-caption">{label}</p>
    <p role="timer" aria-live="off" dir="ltr" className="focus-precision-value">{time}</p>
    <div className="focus-precision-meta"><span>{phase === "running" ? "LIVE SESSION" : phase === "paused" ? "PAUSED" : "READY"}</span><span>{countUp ? "ELAPSED" : `${Math.round(percent)}% COMPLETE`}</span></div>
    <div className="focus-precision-track" aria-hidden="true"><i style={{ transform: `scaleX(${countUp ? 0 : percent / 100})` }} /></div>
  </>;
}

function EditorialFace({ time, label, percent, phase, countUp }: TimerStyleRenderProps) {
  return <>
    <div className="focus-editorial-kicker"><span>TIME STUDY / 06</span><span>{phase === "running" ? "IN SESSION" : phase === "paused" ? "ON HOLD" : "STANDING BY"}</span></div>
    <p role="timer" aria-live="off" dir="ltr" className="focus-editorial-value">{time}</p>
    <div className="focus-editorial-caption"><span>{label}</span><strong>{countUp ? "UP" : String(Math.round(percent)).padStart(2, "0")}<i>{countUp ? "" : "%"}</i></strong></div>
    <div className="focus-editorial-rule"><i style={{ transform: `scaleX(${countUp ? 0 : percent / 100})` }} /></div>
  </>;
}

const MATRIX_GLYPHS: Record<string, string[]> = {
  "0": ["01110","10001","10011","10101","11001","10001","01110"],
  "1": ["00100","01100","00100","00100","00100","00100","01110"],
  "2": ["01110","10001","00001","00010","00100","01000","11111"],
  "3": ["11110","00001","00001","01110","00001","00001","11110"],
  "4": ["00010","00110","01010","10010","11111","00010","00010"],
  "5": ["11111","10000","10000","11110","00001","00001","11110"],
  "6": ["01110","10000","10000","11110","10001","10001","01110"],
  "7": ["11111","00001","00010","00100","01000","01000","01000"],
  "8": ["01110","10001","10001","01110","10001","10001","01110"],
  "9": ["01110","10001","10001","01111","00001","00001","11110"],
  ":": ["00000","00100","00100","00000","00100","00100","00000"],
  "d": ["00000","00001","00001","01101","10011","10011","01101"],
  " ": ["00000","00000","00000","00000","00000","00000","00000"],
};

function MatrixFace({ time, label, percent, countUp }: TimerStyleRenderProps) {
  const value = time.toLowerCase();
  return <>
    <p className="focus-timer-caption">{label}</p>
    <p role="timer" aria-live="off" className="sr-only">{time}</p>
    <div className="focus-matrix-readout" aria-hidden="true" dir="ltr">{value.split("").map((character, index) => {
      const rows = MATRIX_GLYPHS[character] ?? MATRIX_GLYPHS["0"];
      return <span className="focus-matrix-glyph" key={index}>{rows.join("").split("").map((dot, dotIndex) => <i key={dotIndex} className={dot === "1" ? "is-lit" : ""} />)}</span>;
    })}</div>
    <div className="focus-matrix-footer"><span>{countUp ? "STOPWATCH" : "SESSION PROGRESS"}</span><span>{countUp ? "—" : `${Math.round(percent)}%`}</span></div>
  </>;
}

function HolographicFace({ time, label, percent, phase, countUp }: TimerStyleRenderProps) {
  return <>
    <div className="focus-holo-heading"><span>{label}</span><span>{phase === "running" ? "● ACTIVE" : phase === "paused" ? "Ⅱ PAUSED" : "○ IDLE"}</span></div>
    <div className="focus-holo-frame"><span role="timer" aria-live="off" dir="ltr" className="focus-holo-value">{time}</span><i aria-hidden="true" /></div>
    <div className="focus-holo-footer"><span>{countUp ? "CHRONOGRAPH" : "REMAINING"}</span><b>{countUp ? "∞" : `${Math.max(0, 100 - Math.round(percent))}%`}</b></div>
  </>;
}

/**
 * Exactly nine style registrations. Slots 1–4 render the Part 3 designs;
 * slot 9 remains provisional; slots 5–8 have independent faces. The Record type
 * keeps the set exhaustive.
 */
const TIMER_STYLE_RENDERERS: Record<TimerStyle, TimerStyleRenderer> = {
  "focus-style-1": hourglassRenderer,
  "focus-style-2": shadowDigitsRenderer,
  "focus-style-3": dotTimerRenderer,
  "focus-style-4": monoDigitalRenderer,
  "focus-style-5": { face: "focus-face-precision", render: (props) => <PrecisionFace {...props} /> },
  "focus-style-6": { face: "focus-face-editorial", render: (props) => <EditorialFace {...props} /> },
  "focus-style-7": { face: "focus-face-matrix", render: (props) => <MatrixFace {...props} /> },
  "focus-style-8": { face: "focus-face-holographic", render: (props) => <HolographicFace {...props} /> },
  "focus-style-9": { face: PLACEHOLDER_FACE, render: (props) => <PlaceholderFace {...props} /> },
};

export function FocusTimerDisplay({ style, time, label, percent, phase, countUp = false, reducedMotion = false }: FocusTimerDisplayProps) {
  const renderer = TIMER_STYLE_RENDERERS[style];
  const renderProps: TimerStyleRenderProps = {
    time,
    label,
    percent: clamp(percent),
    phase,
    countUp,
    running: phase === "running" && !reducedMotion,
  };
  return <div
    className={cn("focus-timer-glass", reducedMotion && "focus-timer-static")}
    role="group"
    data-timer-style={style}
    data-phase={phase}
    data-count-up={countUp ? "true" : "false"}
    aria-label={`${label} timer`}
  >
    <div className={cn("focus-timer-face", renderer.face)} key={style}>{renderer.render(renderProps)}</div>
  </div>;
}

export const FocusTimerStylePreview = memo(function FocusTimerStylePreview({ style }: { style: TimerStyle }) {
  // Part 3: slots 1–4 have their own CSS silhouettes via
  // `.focus-timer-style-preview--{style}` in globals.css; slots 5–9 still use
  // the generic thumbnail until their designs land.
  return <span className={cn("focus-timer-style-preview", `focus-timer-style-preview--${style}`)} aria-hidden="true"><i /><b /><em /></span>;
});
