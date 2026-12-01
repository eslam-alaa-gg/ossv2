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
 * Styles 1–9 remain the existing options; styles 10–14 add five reference-led
 * faces. Every renderer consumes the same engine-owned snapshot.
 *
 * Engine contract every renderer receives:
 * - `time`     formatted clock text ("MM:SS", "HH:MM:SS" or "Xd HH:MM:SS")
 * - `label`    localized session-mode label
 * - `percent`  clamped 0–100 session progress (always 0 while `countUp`)
 * - `phase`    idle | running | paused
 * - `countUp`  true for stopwatch mode (elapsed shown, percent not meaningful)
 * - `running`  true only when phase === "running" and reduced motion is off
 */

import { memo, type CSSProperties, type ReactNode } from "react";
import type { TimerStyle } from "@/lib/focus";
import { cn } from "@/components/ui";
import { Check, Maximize2, RotateCcw, Settings2 } from "lucide-react";
import { parseTimeParts, splitClockParts, timerSectorProgress, timerSessionProgress } from "./focus-timer-styles/timer-style-math";
import { hourglassRenderer } from "./focus-timer-styles/hourglass-face";
import { shadowDigitsRenderer } from "./focus-timer-styles/shadow-digits-face";
import { dotTimerRenderer } from "./focus-timer-styles/dot-face";
import { monoDigitalRenderer } from "./focus-timer-styles/mono-digital-face";

export type TimerStyleSession = {
  id: string;
  mode: string;
  plannedSeconds: number;
  actualSeconds: number;
  status: string;
  startedAt: string;
};

type FocusTimerDisplayProps = {
  style: TimerStyle;
  time: string;
  label: string;
  percent: number;
  phase: "idle" | "running" | "paused";
  countUp?: boolean;
  reducedMotion?: boolean;
  mode?: string;
  sessions?: TimerStyleSession[];
  activeStartedAt?: string | null;
  locale?: string;
  timeUnitLabels?: { hours: string; minutes: string; seconds: string };
  sessionTabs?: { pomodoro: string; shortBreak: string; longBreak: string };
  sessionModeLabels?: Record<string, string>;
  readyLabel?: string;
  controlLabels?: { start: string; pause: string; resume: string; reset: string; settings: string; fullscreen: string };
  onPrimaryAction?: () => void;
  onReset?: () => void;
  onOpenSettings?: () => void;
  onToggleFullscreen?: () => void;
};

/** Shared, engine-owned state handed to every registered style renderer. */
export type TimerStyleRenderProps = {
  time: string;
  label: string;
  percent: number;
  phase: "idle" | "running" | "paused";
  countUp: boolean;
  running: boolean;
  mode?: string;
  sessions?: TimerStyleSession[];
  activeStartedAt?: string | null;
  locale?: string;
  timeUnitLabels?: { hours: string; minutes: string; seconds: string };
  sessionTabs?: { pomodoro: string; shortBreak: string; longBreak: string };
  sessionModeLabels?: Record<string, string>;
  readyLabel?: string;
  controlLabels?: { start: string; pause: string; resume: string; reset: string; settings: string; fullscreen: string };
  onPrimaryAction?: () => void;
  onReset?: () => void;
  onOpenSettings?: () => void;
  onToggleFullscreen?: () => void;
};

export type TimerStyleRenderer = {
  /** Face modifier class appended to `focus-timer-face` for style-scoped CSS. */
  face: string;
  render: (props: TimerStyleRenderProps) => ReactNode;
};

const clamp = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;

/**
 * Shared fallback face retained only for the provisional Style 9 slot.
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
    <div className="focus-style6-kicker"><span>TIME STUDY / 06</span><span>{phase === "running" ? "IN SESSION" : phase === "paused" ? "ON HOLD" : "STANDING BY"}</span></div>
    <p role="timer" aria-live="off" dir="ltr" className="focus-style6-value">{time}</p>
    <div className="focus-style6-caption"><span>{label}</span><strong>{countUp ? "UP" : String(Math.round(percent)).padStart(2, "0")}<i>{countUp ? "" : "%"}</i></strong></div>
    <div className="focus-style6-rule"><i style={{ transform: `scaleX(${countUp ? 0 : percent / 100})` }} /></div>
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

function RosePomodoroFace({ time, phase, mode, sessionTabs, controlLabels, onPrimaryAction, onReset, onOpenSettings, onToggleFullscreen }: TimerStyleRenderProps) {
  const active = mode === "short_break" ? "short" : mode === "long_break" ? "long" : mode === "stopwatch" ? "none" : "pomodoro";
  const action = phase === "running" ? controlLabels?.pause : phase === "paused" ? controlLabels?.resume : controlLabels?.start;
  return <div className="focus-rose-card">
    <div className="focus-rose-tabs" aria-label={sessionTabs?.pomodoro ?? "Pomodoro"}>
      <span className={active === "pomodoro" ? "is-active" : ""}>{sessionTabs?.pomodoro ?? "Pomodoro"}</span>
      <span className={active === "short" ? "is-active" : ""}>{sessionTabs?.shortBreak ?? "Short Break"}</span>
      <span className={active === "long" ? "is-active" : ""}>{sessionTabs?.longBreak ?? "Long Break"}</span>
    </div>
    <p className="focus-rose-value" role="timer" aria-live="off" dir="ltr">{time}</p>
    <button type="button" className="focus-rose-primary" onClick={onPrimaryAction} disabled={!onPrimaryAction}>{action}</button>
    <div className="focus-rose-actions">
      <button type="button" onClick={onReset} disabled={!onReset || phase === "idle"} aria-label={controlLabels?.reset ?? "Reset"} title={controlLabels?.reset ?? "Reset"}><RotateCcw aria-hidden="true" /></button>
      <button type="button" onClick={onOpenSettings} disabled={!onOpenSettings} aria-label={controlLabels?.settings ?? "Settings"} title={controlLabels?.settings ?? "Settings"}><Settings2 aria-hidden="true" /></button>
      <button type="button" onClick={onToggleFullscreen} disabled={!onToggleFullscreen} aria-label={controlLabels?.fullscreen ?? "Fullscreen"} title={controlLabels?.fullscreen ?? "Fullscreen"}><Maximize2 aria-hidden="true" /></button>
    </div>
  </div>;
}

function ChunkyEspressoFace({ time }: TimerStyleRenderProps) {
  const long = time.length > 5;
  return <p className={`focus-chunky-value${long ? " is-long" : ""}`} role="timer" aria-live="off" dir="ltr">{time}</p>;
}

function sectorPath(fraction: number): string {
  const value = Math.max(0, Math.min(1, fraction));
  if (value <= 0) return "";
  if (value >= 0.999) return "M100 100 L100 28 A72 72 0 1 1 100 172 A72 72 0 1 1 100 28 Z";
  const angle = value * Math.PI * 2;
  const x = 100 + 72 * Math.sin(angle);
  const y = 100 - 72 * Math.cos(angle);
  return `M100 100 L100 28 A72 72 0 ${value > 0.5 ? 1 : 0} 1 ${x} ${y} Z`;
}

function SunsetSectorFace({ time, label, percent, countUp }: TimerStyleRenderProps) {
  const progress = timerSectorProgress(parseTimeParts(time), percent, countUp);
  return <svg className="focus-sector-svg" viewBox="0 0 200 200" role="img" aria-label={`${label}: ${time}`}>
    <circle className="focus-sector-outer" cx="100" cy="100" r="88" />
    {progress > 0 && <path className="focus-sector-pie" d={sectorPath(progress)} />}
    <circle className="focus-sector-inner" cx="100" cy="100" r="27" />
    <text className="focus-sector-time" x="100" y="105" textAnchor="middle">{time}</text>
    <path className="focus-sector-heart" d="M0 -5 C-8 -12 -14 -3 0 8 C14 -3 8 -12 0 -5 Z" transform="translate(100 7)" />
    <path className="focus-sector-heart" d="M0 -5 C-8 -12 -14 -3 0 8 C14 -3 8 -12 0 -5 Z" transform="translate(193 100) rotate(90)" />
    <path className="focus-sector-heart" d="M0 -5 C-8 -12 -14 -3 0 8 C14 -3 8 -12 0 -5 Z" transform="translate(100 193) rotate(180)" />
    <path className="focus-sector-heart" d="M0 -5 C-8 -12 -14 -3 0 8 C14 -3 8 -12 0 -5 Z" transform="translate(7 100) rotate(270)" />
  </svg>;
}

function SplitTileFace({ time, label, timeUnitLabels }: TimerStyleRenderProps) {
  const parts = splitClockParts(time);
  const units = [
    { key: "hours", label: timeUnitLabels?.hours ?? "Hours", value: parts.hours },
    { key: "minutes", label: timeUnitLabels?.minutes ?? "Minutes", value: parts.minutes },
    { key: "seconds", label: timeUnitLabels?.seconds ?? "Seconds", value: parts.seconds },
  ];
  return <div className="focus-split-face" role="timer" aria-label={`${label}: ${time}`} dir="ltr">
    {parts.days > 0 && <span className="focus-split-days">+{parts.days}d</span>}
    <div className="focus-split-groups">{units.map((unit, index) => <div className="focus-split-unit" key={unit.key}>
      <span className="focus-split-label">{unit.label}</span>
      <div className="focus-split-pair">{unit.value.split("").map((digit, digitIndex) => <span className="focus-split-digit" key={`${unit.key}-${digitIndex}`}>{digit}</span>)}</div>
      {index < 2 && <span className="focus-split-colon" aria-hidden="true">:</span>}
    </div>)}</div>
  </div>;
}

function TimelineFace({ time, label, percent, phase, countUp, sessions = [], activeStartedAt, locale, sessionModeLabels, readyLabel }: TimerStyleRenderProps) {
  const completed = sessions.filter((session) => session.status === "completed").slice(0, 3).reverse();
  const dateLabel = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(locale || undefined, { month: "long", day: "numeric" }).format(date);
  };
  const activeProgress = countUp ? timerSectorProgress(parseTimeParts(time), 0, true) : Math.max(0, Math.min(1, percent / 100));
  return <div className="focus-timeline-card">
    <ol className="focus-timeline-list">
      {completed.map((session) => {
        const progress = timerSessionProgress(session.actualSeconds, session.plannedSeconds);
        return <li className="focus-timeline-item is-complete" key={session.id}>
          <span className="focus-timeline-marker"><Check aria-hidden="true" /></span>
          <div className="focus-timeline-content">
            <div className="focus-timeline-heading"><strong>{dateLabel(session.startedAt)}</strong><span>{sessionModeLabels?.[session.mode] ?? session.mode}</span></div>
            <div className="focus-timeline-bar"><i style={{ width: `${progress * 100}%` }} /></div>
          </div>
        </li>;
      })}
      <li className={`focus-timeline-item ${phase === "idle" ? "is-ready" : "is-active"}`}>
        <span className="focus-timeline-marker"><i /></span>
        <div className="focus-timeline-content">
          <div className="focus-timeline-heading"><strong>{phase === "idle" ? (readyLabel ?? "Ready") : activeStartedAt ? dateLabel(activeStartedAt) : label}</strong><span>{phase === "idle" ? label : time}</span></div>
          <div className="focus-timeline-bar"><i style={{ width: `${activeProgress * 100}%` }} /></div>
        </div>
      </li>
    </ol>
    <p className="sr-only" role="timer" aria-live="off">{time}</p>
  </div>;
}

/**
 * One exhaustive registry for the existing styles and five additions.
 * Each renderer receives the same engine-owned state snapshot.
 */
const TIMER_STYLE_RENDERERS: Record<TimerStyle, TimerStyleRenderer> = {
  "focus-style-1": hourglassRenderer,
  "focus-style-2": shadowDigitsRenderer,
  "focus-style-3": dotTimerRenderer,
  "focus-style-4": monoDigitalRenderer,
  "focus-style-5": { face: "focus-face-precision", render: (props) => <PrecisionFace {...props} /> },
  "focus-style-6": { face: "focus-face-style6-editorial", render: (props) => <EditorialFace {...props} /> },
  "focus-style-7": { face: "focus-face-matrix", render: (props) => <MatrixFace {...props} /> },
  "focus-style-8": { face: "focus-face-holographic", render: (props) => <HolographicFace {...props} /> },
  "focus-style-9": { face: PLACEHOLDER_FACE, render: (props) => <PlaceholderFace {...props} /> },
  "focus-style-10": { face: "focus-face-rose-pomodoro", render: (props) => <RosePomodoroFace {...props} /> },
  "focus-style-11": { face: "focus-face-chunky-espresso", render: (props) => <ChunkyEspressoFace {...props} /> },
  "focus-style-12": { face: "focus-face-sunset-sector", render: (props) => <SunsetSectorFace {...props} /> },
  "focus-style-13": { face: "focus-face-split-tiles", render: (props) => <SplitTileFace {...props} /> },
  "focus-style-14": { face: "focus-face-session-timeline", render: (props) => <TimelineFace {...props} /> },
};

export function FocusTimerDisplay({ style, time, label, percent, phase, countUp = false, reducedMotion = false, mode, sessions = [], activeStartedAt, locale, timeUnitLabels, sessionTabs, sessionModeLabels, readyLabel, controlLabels, onPrimaryAction, onReset, onOpenSettings, onToggleFullscreen }: FocusTimerDisplayProps) {
  const renderer = TIMER_STYLE_RENDERERS[style];
  const renderProps: TimerStyleRenderProps = {
    time,
    label,
    percent: clamp(percent),
    phase,
    countUp,
    running: phase === "running" && !reducedMotion,
    mode,
    sessions,
    activeStartedAt,
    locale,
    timeUnitLabels,
    sessionTabs,
    sessionModeLabels,
    readyLabel,
    controlLabels,
    onPrimaryAction,
    onReset,
    onOpenSettings,
    onToggleFullscreen,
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

export const FocusTimerStylePreview = memo(function FocusTimerStylePreview({ style, time = "25:00", percent = 0 }: { style: TimerStyle; time?: string; percent?: number }) {
  // Each registered style has its own selector thumbnail in globals.css.
  const previewStyle = { "--focus-preview-progress": `${clamp(percent)}%` } as CSSProperties;
  const hasLivePreview = style === "focus-style-10" || style === "focus-style-11" || style === "focus-style-12" || style === "focus-style-13" || style === "focus-style-14";
  return <span className={cn("focus-timer-style-preview", `focus-timer-style-preview--${style}`)} style={previewStyle} data-time={time} data-progress={clamp(percent)} aria-hidden="true"><i /><b /><em />{hasLivePreview && <span className="focus-timer-preview-value">{time}</span>}</span>;
});
