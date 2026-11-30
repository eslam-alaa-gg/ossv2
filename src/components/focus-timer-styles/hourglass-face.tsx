"use client";

/**
 * Hourglass face — Part 3 style slot "focus-style-1".
 *
 * Visual specification (reference image, primary source of truth): an elegant
 * digital hourglass silhouette with warm wooden caps, a pale mint glass body
 * outlined in deep navy, amber sand whose top chamber drains and whose bottom
 * chamber mound rises with real session progress, a restrained falling sand
 * stream while running, and a soft elliptical ground shadow.
 *
 * The sand split comes from the shared engine snapshot through
 * `hourglassSandElapsed` — never from local state. Stopwatch sessions (which
 * have no planned duration) cycle a one-minute glass so the sand stays alive
 * without inventing a fake total.
 */

import type { TimerStyleRenderProps, TimerStyleRenderer } from "../focus-timer-display";
import { hourglassSandElapsed, parseTimeParts } from "./timer-style-math";

/* Silhouette geometry (viewBox 128 x 190). */
const GLASS_PATH =
  "M40 24 C26 30 22 46 25 61 C28 78 44 86 57 93 L57 97 C44 104 28 112 25 129 C22 144 26 160 40 166 L88 166 C102 160 106 144 103 129 C100 112 84 104 71 97 L71 93 C84 86 100 78 103 61 C106 46 102 30 88 24 Z";
const TOP_CHAMBER_PATH =
  "M40 24 C26 30 22 46 25 61 C28 78 44 86 57 93 L71 93 C84 86 100 78 103 61 C106 46 102 30 88 24 Z";
const BOTTOM_CHAMBER_PATH =
  "M57 97 L71 97 C84 104 100 112 103 129 C106 144 102 160 88 166 L40 166 C26 160 22 144 25 129 C28 112 44 104 57 97 Z";

const lerp = (from: number, to: number, t: number) => from + (to - from) * Math.min(1, Math.max(0, t));

function HourglassFace({ time, label, percent, phase, countUp, running }: TimerStyleRenderProps) {
  const parts = parseTimeParts(time);
  const elapsed = hourglassSandElapsed(parts, percent, countUp);

  // Top chamber: surface descends from just under the cap toward the neck as
  // sand falls, and the V funnel deepens while it drains.
  const surfaceY = lerp(31, 91, elapsed);
  const funnelY = Math.min(92.5, surfaceY + 8 + 34 * elapsed);
  const topSandD = `M14 ${surfaceY.toFixed(2)} L64 ${funnelY.toFixed(2)} L114 ${surfaceY.toFixed(2)} L114 101 L14 101 Z`;

  // Bottom chamber: the mound apex climbs toward the neck as it fills. The
  // quadratic control point is compensated (2*apex - baseline) so the visible
  // hill crest lands exactly on the intended level.
  const moundTopY = lerp(163, 103, elapsed);
  const moundControlY = 2 * moundTopY - 170;
  const bottomSandD = `M12 170 L12 172 L116 172 L116 170 Q64 ${moundControlY.toFixed(2)} 12 170 Z`;

  const streamVisible = running && elapsed < 0.995;

  return <>
    <p className="focus-timer-caption">{label}</p>
    <svg viewBox="0 0 128 190" className="focus-hourglass-art" aria-hidden="true">
      <defs>
        <linearGradient id="focus-hourglass-sand" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#F6B45C" />
          <stop offset="1" stopColor="#DD7F27" />
        </linearGradient>
        <linearGradient id="focus-hourglass-wood" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#D19A5F" />
          <stop offset="1" stopColor="#A96F35" />
        </linearGradient>
        <clipPath id="focus-hourglass-top-clip"><path d={TOP_CHAMBER_PATH} /></clipPath>
        <clipPath id="focus-hourglass-bottom-clip"><path d={BOTTOM_CHAMBER_PATH} /></clipPath>
      </defs>

      <ellipse className="focus-hourglass-shadow" cx="64" cy="184" rx="36" ry="4.5" />

      {/* Glass tint behind the sand so empty chambers still read as glass. */}
      <path d={GLASS_PATH} className="focus-hourglass-glass" />

      <g clipPath="url(#focus-hourglass-top-clip)">
        <path d={topSandD} fill="url(#focus-hourglass-sand)" />
      </g>
      <g clipPath="url(#focus-hourglass-bottom-clip)">
        <path d={bottomSandD} fill="url(#focus-hourglass-sand)" />
      </g>

      {streamVisible && (
        <line
          x1="64" y1="94" x2="64" y2={Math.max(moundTopY + 2, 101)}
          className="focus-hourglass-stream is-flowing"
        />
      )}

      {/* Outline last so it sits above the sand. */}
      <path d={GLASS_PATH} className="focus-hourglass-frame" />

      <rect x="35" y="19" width="58" height="5" rx="2.5" className="focus-hourglass-cap-lip" />
      <rect x="31" y="7" width="66" height="13" rx="5" className="focus-hourglass-cap" />
      <path d="M37 12.6 H91 M37 15.6 H91" className="focus-hourglass-cap-slats" />
      <rect x="35" y="166" width="58" height="5" rx="2.5" className="focus-hourglass-cap-lip" />
      <rect x="31" y="170" width="66" height="13" rx="5" className="focus-hourglass-cap" />
      <path d="M37 175.6 H91 M37 178.6 H91" className="focus-hourglass-cap-slats" />
    </svg>
    <p role="timer" aria-live="off" dir="ltr" className="focus-timer-value focus-hourglass-value tabular-nums whitespace-nowrap">{time}</p>
    <span className="focus-timer-progress-text">
      {phase === "running" ? "● " : phase === "paused" ? "Ⅱ " : "○ "}
      {countUp ? "ELAPSED" : `${Math.round(percent)}%`}
    </span>
  </>;
}

export const hourglassRenderer: TimerStyleRenderer = {
  face: "focus-face-hourglass",
  render: (props) => <HourglassFace {...props} />,
};
