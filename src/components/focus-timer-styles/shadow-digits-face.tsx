"use client";

/**
 * Shadow Digits face — Part 3 style slot "focus-style-2".
 *
 * Visual specification (reference image, primary source of truth): three
 * ink-outlined square cards on a warm ivory panel; the lower portion of each
 * card fills with a soft tan tone that rises with real progress, and large
 * handwritten-ink digits sit across the fill line. Layered shadows (a hard
 * ink offset plus a soft ambient) give the cards depth. Small hand-drawn
 * accents — diagonal ticks over the last card and a single circle mark under
 * the middle card (which doubles as the phase marker) — finish the look
 * without turning into decoration noise.
 *
 * Card fills come from `shadowDigitFills` on the shared engine snapshot:
 * seconds sweep once per minute, the minutes card carries whole-session
 * progress, and the hours card sweeps per hour. Digits re-key on change so
 * each transition is a smooth 220 ms settle, killed under reduced motion.
 */

import type { TimerStyleRenderProps, TimerStyleRenderer } from "../focus-timer-display";
import { parseTimeParts, shadowDigitFills } from "./timer-style-math";

function ShadowDigitsFace({ time, label, percent, countUp }: TimerStyleRenderProps) {
  const parts = parseTimeParts(time);
  const fills = shadowDigitFills(parts, percent, countUp);
  const cards = [
    { key: "hours", value: String(parts.hours).padStart(2, "0"), fill: fills.hoursFill },
    { key: "minutes", value: String(parts.minutes).padStart(2, "0"), fill: fills.minutesFill },
    { key: "seconds", value: String(parts.seconds).padStart(2, "0"), fill: fills.secondsFill },
  ];

  return <>
    <p className="focus-timer-caption">{label}</p>
    <div className="focus-shadow-stage" data-days={parts.days > 0 ? parts.days : undefined}>
      {parts.days > 0 && <span className="focus-shadow-days" aria-hidden="true">{parts.days}d</span>}
      <div className="focus-shadow-cards" dir="ltr" role="timer" aria-live="off" aria-label={time}>
        {cards.map((card) => <span key={card.key} className="focus-shadow-card" aria-hidden="true">
          <span className="focus-shadow-fill" style={{ height: `${(card.fill * 100).toFixed(1)}%` }} />
          <span key={`${card.key}-${card.value}`} className="focus-shadow-digit">{card.value}</span>
        </span>)}
        <span className="focus-shadow-ticks" />
      </div>
      <span className="focus-shadow-mark" aria-hidden="true" />
    </div>
  </>;
}

export const shadowDigitsRenderer: TimerStyleRenderer = {
  face: "focus-face-shadow-digits",
  render: (props) => <ShadowDigitsFace {...props} />,
};
