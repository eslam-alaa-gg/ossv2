"use client";

/**
 * Mono Digital face — Part 3 style slot "focus-style-4".
 *
 * Visual specification (reference image, primary source of truth): a minimal
 * near-black composition dominated by huge, heavy monospaced digits with
 * perfectly stable widths. A faint wide-tracked caption and a two-pixel
 * progress hairline along the bottom edge are the only decoration; the
 * countdown digits are the hero. The colon breathes softly while running and
 * freezes when paused or when reduced motion is on.
 *
 * Time text comes verbatim from the shared engine; the progress hairline uses
 * the engine's clamped percent (hidden in stopwatch mode, which has no
 * meaningful percent). Monospace + tabular numerals guarantee digit cells
 * never shift while counting.
 */

import { Fragment } from "react";
import type { TimerStyleRenderProps, TimerStyleRenderer } from "../focus-timer-display";
import { parseTimeParts } from "./timer-style-math";

function MonoDigitalFace({ time, label, percent, phase, countUp, running }: TimerStyleRenderProps) {
  const parts = parseTimeParts(time);
  const segments = time.split(":");

  return <div className="focus-mono-stage" data-days={parts.days > 0 ? "true" : "false"}>
    <p className="focus-mono-caption">{label}</p>
    <p role="timer" aria-live="off" dir="ltr" className="focus-mono-value tabular-nums whitespace-nowrap">
      {segments.map((segment, index) => <Fragment key={index}>
        {index > 0 && <span className={running ? "focus-mono-colon is-breathing" : "focus-mono-colon"}>:</span>}
        <span className="focus-mono-seg">{segment}</span>
      </Fragment>)}
    </p>
    <span className="focus-mono-status">{phase === "running" ? "●" : phase === "paused" ? "Ⅱ" : "○"}</span>
    {!countUp && <span className="focus-mono-progress" aria-hidden="true"><i style={{ transform: `scaleX(${(percent / 100).toFixed(4)})` }} /></span>}
  </div>;
}

export const monoDigitalRenderer: TimerStyleRenderer = {
  face: "focus-face-mono",
  render: (props) => <MonoDigitalFace {...props} />,
};
