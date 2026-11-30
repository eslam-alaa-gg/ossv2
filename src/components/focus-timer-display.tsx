"use client";

import { memo, type CSSProperties, type ReactNode } from "react";
import type { TimerStyle } from "@/lib/focus";
import { cn } from "@/components/ui";

type FocusTimerDisplayProps = {
  style: TimerStyle;
  time: string;
  label: string;
  percent: number;
  phase: "idle" | "running" | "paused";
  countUp?: boolean;
  reducedMotion?: boolean;
};

const clamp = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
const segment = (value: number, start: number, end: number) => clamp(((value - start) / (end - start)) * 100);
const FACE_VARIANT: Partial<Record<TimerStyle, string>> = {
  "growing-tree": "tree",
  "session-blocks": "blocks",
  "particle-flow": "particles",
  "journey-timer": "journey",
  "geometric-timer": "geometric",
  "candle-time": "candle",
  "dot-matrix": "dotmatrix",
  "editorial-clock": "editorial",
  "capsule-flow": "capsule",
  "radial-clock": "radial",
  "split-flip": "split",
  "digital-classic": "classic",
  "flip-clock": "flip",
  "shadow-digits": "shadow",
  "dot-timer": "dots",
  "mono-digital": "mono",
};

function timeParts(value: string) {
  const clean = value.replace(/^\d+d\s+/, "");
  const parts = clean.split(":");
  return parts.length >= 3 ? parts.slice(-3) : ["00", parts[0] ?? "00", parts[1] ?? "00"];
}

const DOT_GLYPHS: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  "6": ["01111", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "11110"],
  ":": ["00000", "00100", "00100", "00000", "00100", "00100", "00000"],
};

function DotMatrixTime({ value }: { value: string }) {
  return <span className="focus-dot-digits" aria-hidden="true">
    {value.replace(/^\d+d\s+/, "").split("").map((character, index) => <span className="focus-dot-glyph" key={`${character}-${index}`}>
      {(DOT_GLYPHS[character] ?? DOT_GLYPHS["0"]).join("").split("").map((lit, dot) => <i key={dot} className={lit === "1" ? "is-lit" : ""} />)}
    </span>)}
  </span>;
}

function SplitDigit({ value, index }: { value: string; index: number }) {
  return <span className="focus-split-digit" key={`${index}-${value}`}>
    <span className="focus-split-digit-top">{value}</span>
    <span className="focus-split-digit-bottom">{value}</span>
    <span className="focus-split-digit-flap" aria-hidden="true">{value}</span>
  </span>;
}

function FlipDigit({ value, index }: { value: string; index: number }) {
  if (value === ":") return <span className="focus-flip-separator" key={`separator-${index}`}>:</span>;
  return <span className="focus-flip-digit" key={`${index}-${value}`}>
    <span className="focus-flip-top">{value}</span>
    <span className="focus-flip-bottom">{value}</span>
    <span className="focus-flip-flap" aria-hidden="true">{value}</span>
  </span>;
}

export function FocusTimerDisplay({ style, time, label, percent, phase, countUp = false, reducedMotion = false }: FocusTimerDisplayProps) {
  const progress = clamp(percent);
  const p = progress / 100;
  const remaining = 100 - progress;
  const sandUpperScale = Math.sqrt(1 - p);
  const sandLowerScale = Math.sqrt(p);
  const parts = timeParts(time);
  const days = time.match(/^(\d+)d\s+/)?.[1];
  const running = phase === "running" && !reducedMotion;
  const wholeTimer = <p role="timer" aria-live="off" dir="ltr" className="focus-timer-value tabular-nums whitespace-nowrap">{time}</p>;
  const hiddenTimer = <p role="timer" aria-live="off" dir="ltr" className="sr-only">{time}</p>;
  const caption = <p className="focus-timer-caption">{label}</p>;
  const progressText = <span className="focus-timer-progress-text">{Math.round(progress)}%</span>;

  let visualization: ReactNode;
  switch (style) {
    // The four original styles keep their names, but now each has a deliberately
    // different composition: orbit, instrument, type specimen, and fluid rail.
    case "ring":
      visualization = <>
        <svg className="focus-ring-art" viewBox="0 0 240 240" aria-hidden="true">
          <circle cx="120" cy="120" r="99" className="focus-ring-track" />
          <circle cx="120" cy="120" r="99" className="focus-ring-value" pathLength="100" style={{ strokeDashoffset: 100 - progress }} />
          <circle cx="120" cy="120" r="84" className="focus-ring-inner" />
          <circle cx="120" cy="21" r="3" className="focus-ring-origin" />
        </svg>
        <div className="focus-ring-center">{caption}{wholeTimer}{!countUp && progressText}</div>
      </>;
      break;

    case "digital":
      visualization = <>
        <div className="focus-digital-instrument">
          <div className="focus-digital-meta"><span>FOCUS / TIMER</span><span>{!countUp && progressText}</span></div>
          <div className="focus-digital-window">{wholeTimer}</div>
          <div className="focus-digital-lights" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} className={!countUp && i < Math.ceil(progress / 100 * 18) ? "is-lit" : ""} />)}</div>
          <div className="focus-digital-label">{caption}<span>{phase === "running" ? "● LIVE" : phase === "paused" ? "Ⅱ HOLD" : "○ READY"}</span></div>
        </div>
      </>;
      break;

    case "minimal":
      visualization = <>
        <div className="focus-minimal-heading"><span>TIME /</span><span>{label}</span></div>
        {wholeTimer}
        <div className="focus-minimal-baseline"><i style={{ transform: `scaleX(${countUp ? 0 : p})` }} /><span>{countUp ? "—" : String(Math.round(progress)).padStart(2, "0")}</span></div>
      </>;
      break;

    case "bar":
      visualization = <>
        <div className="focus-bar-heading">{caption}<div>{wholeTimer}{!countUp && progressText}</div></div>
        <div className="focus-bar-vessel" aria-hidden="true"><i style={{ transform: `scaleX(${countUp ? 0 : p})` }} /><b style={{ left: `${countUp ? 0 : progress}%` }} /></div>
        <div className="focus-bar-labels"><span>START</span><span>{countUp ? "ELAPSED" : "SESSION"}</span><span>END</span></div>
      </>;
      break;

    case "growing-tree": {
      const treeTrunk = segment(progress, 0, 72);
      const treeBranches = segment(progress, 18, 82);
      const treeLeaves = segment(progress, 52, 100);
      visualization = <>
        {caption}
        <svg viewBox="0 0 220 160" className="focus-tree-art" aria-hidden="true">
          <path d="M18 128H202" className="focus-tree-soil" />
          <path d="M110 127 C93 139 82 145 69 155 M110 127 C127 139 139 145 153 155" className="focus-tree-roots" pathLength="100" style={{ strokeDasharray: 100, strokeDashoffset: 100 - treeTrunk }} />
          <path d="M110 129 C108 104 112 78 110 40" className="focus-tree-trunk" pathLength="100" style={{ strokeDasharray: 100, strokeDashoffset: 100 - treeTrunk }} />
          <path d="M110 91 C94 83 81 69 70 52 M111 80 C128 69 140 55 151 40 M109 108 C91 103 78 94 63 81 M111 100 C130 94 146 82 161 66" className="focus-tree-branch" pathLength="100" style={{ strokeDasharray: 100, strokeDashoffset: 100 - treeBranches }} />
          {[[70,52],[151,40],[63,81],[161,66],[91,68],[130,56],[110,34],[84,45],[143,29],[55,69],[174,55],[108,20]].map(([x,y], i) => <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 8 : 6} className="focus-tree-leaf" style={{ opacity: treeLeaves / 100, transform: `scale(${.55 + treeLeaves / 220})`, transformOrigin: `${x}px ${y}px` }} />)}
          <path d="M110 128 C103 121 104 113 110 108 C117 114 117 122 110 128Z" className="focus-tree-sprout" style={{ transform: `scale(${.68 + p * .32})` }} />
          <ellipse cx="110" cy="131" rx="42" ry="5" className="focus-tree-shadow" />
        </svg>
        {wholeTimer}
      </>;
      break;
    }

    case "session-blocks":
      visualization = <>
        <div className="focus-block-heading">{wholeTimer}<span>{caption}{!countUp && <b>{Math.round(progress)}% BUILT</b>}</span></div>
        <div className="focus-block-grid" aria-hidden="true">{Array.from({ length: 20 }, (_, i) => <i key={i} className={!countUp && (i + 1) / 20 <= p ? "is-filled" : ""} style={{ "--block-index": i } as CSSProperties} />)}</div>
        <div className="focus-block-foot"><span>01</span><span>SESSION UNITS</span><span>20</span></div>
      </>;
      break;

    case "morph": {
      const shape = `${46 + p * 13}% ${54 - p * 13}% ${40 + p * 18}% ${60 - p * 18}% / ${55 - p * 14}% ${42 + p * 17}% ${58 - p * 17}% ${45 + p * 14}%`;
      visualization = <>
        <div className={cn("focus-morph-orb", running && "is-running")} style={{ borderRadius: shape, transform: `rotate(${progress * .55}deg) scale(${.94 + p * .08})` }}>
          <span className="focus-morph-halo" />{wholeTimer}
          {!countUp && <i className="focus-morph-percent">{Math.round(progress)}%</i>}
        </div>
        {caption}
      </>;
      break;
    }

    case "origami":
      visualization = <>
        {caption}
        <svg viewBox="0 0 220 144" className="focus-origami-art" aria-hidden="true">
          <polygon points="110,7 181,48 110,70 39,48" className="focus-paper-top" />
          <polygon points="39,48 110,70 110,137 39,96" className="focus-paper-left" style={{ transform: `rotateY(${p * 34}deg)` }} />
          <polygon points="181,48 110,70 110,137 181,96" className="focus-paper-right" style={{ transform: `rotateY(${-p * 34}deg)` }} />
          <polygon points="110,7 110,70 39,48" className="focus-paper-fold" style={{ opacity: .4 + p * .6 }} />
          <path d="M39 48L110 137L181 48M110 7V137" className="focus-paper-crease" />
        </svg>
        {wholeTimer}
        <div className="focus-origami-progress"><i style={{ transform: `scaleX(${countUp ? 0 : p})` }} /></div>
      </>;
      break;

    case "particle-flow":
      visualization = <>
        {caption}{wholeTimer}
        <svg viewBox="0 0 300 112" className={cn("focus-particle-art", running && "is-running")} aria-hidden="true">
          <path d="M12 58 C55 9 95 103 145 55 S235 8 288 58" className="focus-particle-trail" />
          {Array.from({ length: 28 }, (_, i) => {
            const x = 13 + i * 10.1;
            const y = 56 + Math.sin(i * .48) * 27;
            return <circle key={i} cx={x} cy={y} r={i % 5 === 0 ? 3 : 2} className={!countUp && i / 27 <= p ? "is-passed" : ""} style={{ "--particle-delay": `${i * -0.17}s` } as CSSProperties} />;
          })}
        </svg>
        {!countUp && <span className="focus-particle-readout">{Math.round(progress)}% THROUGH THE FIELD</span>}
      </>;
      break;

    case "journey-timer":
      visualization = <>
        {caption}{wholeTimer}
        <svg viewBox="0 0 300 122" className="focus-journey-art" aria-hidden="true">
          <path d="M18 93 C51 93 48 28 88 28 H120 C156 28 149 92 186 92 C220 92 216 42 282 42" className="focus-journey-road" />
          <path d="M18 93 C51 93 48 28 88 28 H120 C156 28 149 92 186 92 C220 92 216 42 282 42" className="focus-journey-progress" pathLength="100" style={{ strokeDasharray: 100, strokeDashoffset: 100 - progress }} />
          {[18, 88, 150, 216, 282].map((x, i) => <circle key={i} cx={x} cy={[93,28,60,68,42][i]} r={i === 0 || i === 4 ? 4 : 3} className={!countUp && progress >= i * 25 ? "focus-journey-stop is-passed" : "focus-journey-stop"} />)}
          <circle cx={18 + p * 264} cy={93 - Math.sin(p * Math.PI) * 55 + Math.sin(p * Math.PI * 2) * 10} r="7" className="focus-journey-marker" />
        </svg>
        <div className="focus-journey-labels"><span>BEGIN</span><span>{countUp ? "IN PROGRESS" : `${Math.round(progress)}%`}</span><span>ARRIVE</span></div>
      </>;
      break;

    case "geometric-timer":
      visualization = <>
        <svg viewBox="0 0 220 166" className="focus-geo-art" aria-hidden="true">
          <polygon points="110,8 192,48 192,118 110,158 28,118 28,48" className="focus-geo-outer" />
          <polygon points="110,27 173,59 173,107 110,139 47,107 47,59" className="focus-geo-middle" style={{ transform: `scale(${.74 + p * .24})` }} />
          <polygon points="110,47 151,68 151,98 110,119 69,98 69,68" className="focus-geo-inner" style={{ transform: `rotate(${progress * .36}deg) scale(${.72 + p * .28})` }} />
          <path d="M28 48L110 92L192 48M28 118L110 74L192 118M110 8V158" className="focus-geo-lines" />
          <circle cx="110" cy="83" r="3" className="focus-geo-point" />
        </svg>
        {wholeTimer}{caption}
      </>;
      break;

    case "candle-time":
      visualization = <>
        {caption}
        <div className="focus-candle-scene" aria-hidden="true">
          <span className={cn("focus-candle-glow", running && "is-lit")} />
          <span className={cn("focus-candle-flame", running && "is-flickering")} />
          <i className="focus-candle-wick" />
          <div className="focus-candle-wax"><span style={{ height: `${countUp ? 100 : remaining}%` }} /><i /></div>
          <b className="focus-candle-pool" />
        </div>
        {wholeTimer}
        {!countUp && <span className="focus-candle-label">{Math.round(remaining)}% OF THE CANDLE REMAINS</span>}
      </>;
      break;

    case "hourglass": {
      const u = sandUpperScale;
      const l = sandLowerScale;
      visualization = <>
        {caption}
        <svg viewBox="0 0 140 176" className="focus-hourglass-art" aria-hidden="true">
          <defs>
            <linearGradient id="focus-sand" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#f6b254" />
              <stop offset="1" stopColor="#cf7a28" />
            </linearGradient>
            <linearGradient id="focus-cap" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#a87448" />
              <stop offset="1" stopColor="#8a5a34" />
            </linearGradient>
          </defs>
          <rect x="22" y="6" width="96" height="14" rx="7" fill="url(#focus-cap)" className="focus-hourglass-cap" />
          <rect x="22" y="156" width="96" height="14" rx="7" fill="url(#focus-cap)" className="focus-hourglass-cap" />
          <g className="focus-hourglass-grain">
            <path d="M32 13H108M32 163H108" />
          </g>
          <path d="M32 20C32 54 50 62 70 88C90 62 108 54 108 20" className="focus-hourglass-glass" />
          <path d="M32 156C32 122 50 114 70 88C90 114 108 122 108 156" className="focus-hourglass-glass" />
          <path d={`M${70 - 36 * u} ${88 - 62 * u} L${70 + 36 * u} ${88 - 62 * u} L70 88Z`} fill="url(#focus-sand)" className="focus-hourglass-upper" />
          <path d={`M70 88 C70 96 ${70 - 30 * l} ${100 + 20 * l} ${70 - 30 * l} ${146} L${70 + 30 * l} 146 C${70 + 30 * l} ${100 + 20 * l} 70 96 70 88Z`} fill="url(#focus-sand)" className="focus-hourglass-lower" />
          {running && !countUp && progress < 100 && <path d="M70 88V104" className="focus-hourglass-stream" />}
          <path d="M70 86V90" className="focus-hourglass-neck" />
          <ellipse cx="70" cy="172" rx="40" ry="3" className="focus-hourglass-shadow" />
        </svg>
        {wholeTimer}
        {!countUp && <div className="focus-hourglass-readout"><span>REMAINING {Math.round(remaining)}%</span><span>ELAPSED {Math.round(progress)}%</span></div>}
      </>;
      break;
    }

    case "shadow-digits":
      visualization = <>
        {caption}
        <div className="focus-shadow-units" dir="ltr" aria-hidden="true">{parts.map((part, i) => <div className="focus-shadow-unit" key={i}>
          <div className="focus-shadow-card" key={part}>
            <span className="focus-shadow-digit">{part}</span>
            <span className="focus-shadow-echo" aria-hidden="true">{part}</span>
            <i className="focus-shadow-rule" />
          </div>
          <small>{["HOURS", "MINUTES", "SECONDS"][i]}</small>
        </div>)}</div>
        {hiddenTimer}
        {days && <span className="focus-flip-days">{days} DAYS</span>}
        {!countUp && <div className="focus-shadow-progress"><i style={{ transform: `scaleX(${countUp ? 0 : p})` }} /></div>}
      </>;
      break;

    case "dot-timer": {
      const dotCount = 30;
      const activeDot = Math.floor(p * dotCount);
      visualization = <>
        {caption}
        <div className="focus-dots-stage" aria-hidden="true">
          <svg viewBox="0 0 220 220" className="focus-dots-art">
            {Array.from({ length: dotCount }, (_, i) => {
              const angle = -90 + i * (360 / dotCount);
              const x = 110 + Math.cos(angle * Math.PI / 180) * 86;
              const y = 110 + Math.sin(angle * Math.PI / 180) * 86;
              const isLit = !countUp && i < activeDot;
              const isNext = running && !countUp && progress < 100 && i === activeDot;
              return <circle key={i} cx={x} cy={y} r={isLit ? 5 : 3.6} className={cn("focus-dots-point", isLit && "is-lit", isNext && "is-next")} />;
            })}
            <path d="M82 152 C98 166 122 166 138 152" className="focus-dots-arc" />
          </svg>
          {wholeTimer}
        </div>
        {!countUp && <span className="focus-dots-readout">{Math.round(progress)}%</span>}
      </>;
      break;
    }

    case "mono-digital":
      visualization = <>
        <div className="focus-mono-heading"><span>{caption}</span><span>{phase === "running" ? "● LIVE" : phase === "paused" ? "Ⅱ HOLD" : "○ READY"}</span></div>
        {wholeTimer}
        {!countUp && <div className="focus-mono-track" aria-hidden="true"><i style={{ transform: `scaleX(${countUp ? 0 : p})` }} /></div>}
      </>;
      break;

    case "dot-matrix":
      visualization = <>
        {caption}{days && <span className="focus-dot-days">{days}d</span>}<DotMatrixTime value={time} />{hiddenTimer}
      </>;
      break;

    case "editorial-clock":
      visualization = <>
        <div className="focus-editorial-top"><span>TIME / REMAINING</span><span>{countUp ? "CHRONOGRAPH" : "NO. 01"}</span></div>
        <div className="focus-editorial-time">{wholeTimer}</div>
        <div className="focus-editorial-bottom"><span>{caption}</span>{!countUp && <strong>{String(Math.round(progress)).padStart(2, "0")}<i>%</i></strong>}</div>
        <div className="focus-editorial-rule"><i style={{ transform: `scaleX(${countUp ? 0 : p})` }} /></div>
      </>;
      break;

    case "timeline":
      visualization = <>
        <div className="focus-timeline-header">{caption}{wholeTimer}</div>
        <div className="focus-timeline-track" aria-hidden="true">
          <div className="focus-timeline-fill" style={{ transform: `scaleX(${countUp ? 0 : p})` }} />
          {Array.from({ length: 13 }, (_, i) => <i key={i} className={!countUp && i / 12 <= p ? "is-passed" : ""} />)}
          {!countUp && <b style={{ left: `${progress}%` }} />}
        </div>
        <div className="focus-timeline-labels"><span>START</span><span>{countUp ? "ELAPSED" : `${Math.round(progress)}% COMPLETE`}</span><span>END</span></div>
      </>;
      break;

    case "capsule-flow":
      visualization = <>
        {caption}{wholeTimer}
        <div className="focus-capsule-path" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <span key={i} className={!countUp && progress >= (i + 1) / 7 * 100 ? "is-filled" : ""}><i /></span>)}</div>
        {!countUp && <span className="focus-capsule-caption">{Math.round(progress)} / 100 UNITS</span>}
      </>;
      break;

    case "radial-clock":
      visualization = <>
        <svg viewBox="0 0 240 240" className="focus-radial-art" aria-hidden="true">
          {Array.from({ length: 60 }, (_, i) => <line key={i} x1="120" y1="9" x2="120" y2={i % 5 === 0 ? 24 : 17} transform={`rotate(${i * 6} 120 120)`} className={!countUp && i / 60 * 100 <= progress ? "is-lit" : ""} />)}
          <circle cx="120" cy="120" r="86" className="focus-radial-track" />
          <circle cx="120" cy="120" r="86" className="focus-radial-sweep" pathLength="100" style={{ strokeDashoffset: 100 - progress }} />
          <path d="M120 120V55M120 120L158 139" className="focus-radial-hands" />
          <circle cx="120" cy="120" r="4" className="focus-radial-pin" />
        </svg>
        <div className="focus-radial-center">{wholeTimer}{caption}</div>
      </>;
      break;

    case "split-flip":
      visualization = <>
        {caption}
        <div className="focus-split-units" dir="ltr" aria-hidden="true">{parts.map((part, i) => <div className="focus-split-unit" key={i}>
          <div className="focus-split-card">{part.split("").map((digit, digitIndex) => <SplitDigit value={digit} index={digitIndex} key={`${digitIndex}-${digit}`} />)}</div>
          <small>{["HOURS", "MINUTES", "SECONDS"][i]}</small>
        </div>)}</div>
        {hiddenTimer}
        {days && <span className="focus-flip-days">{days} DAYS</span>}
        <div className="focus-split-progress"><i style={{ transform: `scaleX(${countUp ? 0 : p})` }} /></div>
      </>;
      break;

    case "digital-classic":
      visualization = <>
        <div className="focus-classic-case">
          <div className="focus-classic-brand"><span>CHRONO</span><i>•</i><span>01</span></div>
          <div className="focus-classic-window">{wholeTimer}</div>
          <div className="focus-classic-bottom"><span>{caption}</span><span>{phase === "running" ? "● RUN" : phase === "paused" ? "Ⅱ PAUSE" : "○ SET"}</span></div>
          <div className="focus-classic-meter" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} className={!countUp && i / 24 <= p ? "is-lit" : ""} />)}</div>
        </div>
      </>;
      break;

    case "flip-clock": {
      const clockDigits = time.replace(/^\d+d\s+/, "").split("");
      visualization = <>
        <div className="focus-flip-heading"><span>{caption}</span><span>{!countUp && progressText}</span></div>
        <div className="focus-flip-units" dir="ltr" aria-hidden="true">{clockDigits.map((digit, index) => <FlipDigit value={digit} index={index} key={`${index}-${digit}`} />)}</div>
        {hiddenTimer}
        {days && <span className="focus-flip-days">{days} DAYS</span>}
        <div className="focus-flip-footer"><span>SESSION / PROGRESS</span><b>{countUp ? "STOPWATCH" : `${Math.round(progress)}%`}</b></div>
      </>;
      break;
    }

    default: {
      const exhaustiveCheck: never = style;
      visualization = exhaustiveCheck;
    }
  }

  return <div
    className={cn("focus-timer-glass", reducedMotion && "focus-timer-static")}
    role="group"
    data-timer-style={style}
    data-phase={phase}
    data-count-up={countUp ? "true" : "false"}
    aria-label={`${label} timer`}
  >
    <div className={`focus-timer-face focus-face-${FACE_VARIANT[style] ?? style}`} key={style}>{visualization}</div>
  </div>;
}

export const FocusTimerStylePreview = memo(function FocusTimerStylePreview({ style }: { style: TimerStyle }) {
  return <span className={`focus-timer-style-preview focus-timer-style-preview--${style}`} aria-hidden="true"><i /><b /><em /></span>;
});
