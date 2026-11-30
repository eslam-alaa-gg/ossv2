"use client";

/**
 * Dot Timer face — Part 3 style slot "focus-style-3".
 *
 * Visual specification (reference image, primary source of truth): a near-
 * black panel holding a ring of twenty-four discrete, evenly spaced dots with
 * a large bold white countdown numeral in the middle and a small white smile
 * arc beneath it. Individual dots carry the session progress: the lit (white)
 * arc shrinks dot by dot with remaining time — in the final stretch only the
 * two dots at twelve o'clock stay lit, exactly as in the reference. This is a
 * discrete dot constellation, not a continuous progress ring: there is no
 * stroke, no conic gradient, and the frontier advances in visible dot steps.
 *
 * The lit count comes from `dotTimerLitCount` on the shared engine snapshot;
 * stopwatch sessions sweep a one-minute window. Only dot fill/radius change
 * per event, so updates stay cheap and smooth, and all motion is disabled
 * under reduced-motion preferences.
 */

import type { TimerStyleRenderProps, TimerStyleRenderer } from "../focus-timer-display";
import { DOT_TIMER_DOTS, dotTimerLitCount, parseTimeParts } from "./timer-style-math";

const CENTER = 100;
const RADIUS = 80;
const STEP_ANGLE = 360 / DOT_TIMER_DOTS;

function DotFace({ time, percent, countUp, running }: TimerStyleRenderProps) {
  const parts = parseTimeParts(time);
  const litCount = dotTimerLitCount(parts, percent, countUp);

  const dots = Array.from({ length: DOT_TIMER_DOTS }, (_, index) => {
    const angle = ((-90 + index * STEP_ANGLE) * Math.PI) / 180;
    const x = CENTER + RADIUS * Math.cos(angle);
    const y = CENTER + RADIUS * Math.sin(angle);
    const isLit = index < litCount;
    const isHead = index === litCount - 1;
    return <circle
      key={index}
      cx={x.toFixed(2)}
      cy={y.toFixed(2)}
      r={isHead ? 5.6 : 4.4}
      className={isHead ? "focus-dot is-head" : isLit ? "focus-dot is-lit" : "focus-dot"}
    />;
  });

  return <div className="focus-dot-stage">
    <div className="focus-dot-arena">
      <svg viewBox="0 0 200 200" className="focus-dot-ring" aria-hidden="true" data-running={running ? "true" : "false"}>
        {dots}
        <path d="M78 131 Q100 150 122 131" className="focus-dot-arc" />
      </svg>
      <p role="timer" aria-live="off" dir="ltr" data-days={parts.days > 0 ? "true" : "false"} className="focus-dot-value tabular-nums whitespace-nowrap">{time}</p>
    </div>
  </div>;
}

export const dotTimerRenderer: TimerStyleRenderer = {
  face: "focus-face-dot",
  render: (props) => <DotFace {...props} />,
};
