"use client";

import type { TimerStyle } from "@/lib/focus";
import { cn } from "@/components/ui";

type FocusTimerDisplayProps = {
  style: TimerStyle;
  time: string;
  label: string;
  taskLabel: string;
  percent: number;
  phase: "idle" | "running" | "paused";
  reducedMotion?: boolean;
};

const clamp = (value: number) => Math.max(0, Math.min(100, value));

function timeParts(value: string) {
  const clean = value.replace(/^\d+d\s+/, "");
  const parts = clean.split(":");
  return parts.length >= 3 ? parts.slice(-3) : ["00", parts[0] ?? "00", parts[1] ?? "00"];
}

export function FocusTimerDisplay({ style, time, label, taskLabel, percent, phase, reducedMotion = false }: FocusTimerDisplayProps) {
  const progress = clamp(percent);
  const remaining = 100 - progress;
  const parts = timeParts(time);
  const days = time.match(/^(\d+)d\s+/)?.[1];
  const activeBlocks = Math.round(progress / 100 * 12);
  const activeDots = Math.round(progress / 100 * 24);
  const running = phase === "running" && !reducedMotion;
  const timerClass = "focus-timer-value tabular-nums whitespace-nowrap";
  const timer = <p role="timer" aria-live="off" className={timerClass}>{time}</p>;
  const caption = <p className="focus-timer-caption">{label}</p>;
  const task = <p className="focus-timer-task" title={taskLabel}>{taskLabel}</p>;

  return (
    <div className={cn("focus-timer-glass", reducedMotion && "focus-timer-static")} data-timer-style={style}>
      {style === "ring" && <div className="focus-timer-face focus-timer-ring">
        <svg viewBox="0 0 240 240" aria-hidden className="focus-timer-ring-svg"><circle cx="120" cy="120" r="105" className="focus-timer-track" /><circle cx="120" cy="120" r="105" className="focus-timer-progress" style={{ strokeDashoffset: 659.7 * (1 - progress / 100) }} /></svg>
        <div className="focus-timer-center">{caption}{timer}{task}</div>
      </div>}

      {style === "digital" && <div className="focus-timer-face focus-timer-digital">{caption}<div className="focus-timer-digital-screen">{timer}</div><div className="focus-timer-progress-track"><i style={{ width: `${progress}%` }} /></div>{task}</div>}

      {style === "minimal" && <div className="focus-timer-face focus-timer-minimal">{caption}{timer}<span className="focus-timer-minimal-rule" />{task}</div>}

      {style === "bar" && <div className="focus-timer-face focus-timer-bar">{caption}{timer}<div className="focus-timer-progress-track"><i style={{ width: `${progress}%` }} /></div><div className="focus-timer-meta"><span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{taskLabel}</span><b>{Math.round(progress)}%</b></div></div>}

      {style === "growing-tree" && <div className="focus-timer-face focus-timer-growing-tree">
        {caption}<div className="focus-tree-stage" aria-hidden><span>{progress < 34 ? "🌱" : progress < 72 ? "🌿" : "🌳"}</span><i /></div>{timer}<div className="focus-timer-progress-track"><i style={{ width: `${progress}%` }} /></div>{task}
      </div>}

      {style === "session-blocks" && <div className="focus-timer-face focus-timer-session-blocks">
        {caption}{timer}<div className="focus-session-block-grid" aria-hidden>{Array.from({ length: 12 }, (_, index) => <i key={index} className={index < activeBlocks ? "is-active" : ""} />)}</div>{task}
      </div>}

      {style === "morph" && <div className="focus-timer-face focus-timer-morph">
        <div className={cn("focus-morph-orb", running && "is-running")}><div>{timer}</div></div>{caption}{task}
      </div>}

      {style === "origami" && <div className="focus-timer-face focus-timer-origami">
        <div className="focus-origami-fold" aria-hidden />{caption}{timer}<div className="focus-origami-progress"><i style={{ width: `${progress}%` }} /></div>{task}
      </div>}

      {style === "particle-flow" && <div className="focus-timer-face focus-timer-particle-flow">
        {caption}{timer}<div className={cn("focus-particle-stream", running && "is-running")} aria-hidden>{Array.from({ length: 24 }, (_, index) => <i key={index} className={index < activeDots ? "is-active" : ""} style={{ animationDelay: `${index * 35}ms` }} />)}</div>{task}
      </div>}

      {style === "journey-timer" && <div className="focus-timer-face focus-timer-journey">
        {caption}{timer}<div className="focus-journey-track" aria-hidden><i style={{ width: `${progress}%` }} />{[0, 50, 100].map((point) => <b key={point} style={{ left: `${point}%` }} className={progress >= point ? "is-reached" : ""} />)}</div><div className="focus-timer-meta"><span>START</span><span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{taskLabel}</span><span>FINISH</span></div>
      </div>}

      {style === "geometric-timer" && <div className="focus-timer-face focus-timer-geometric">
        <svg viewBox="0 0 220 150" className={cn("focus-geometric-art", running && "is-running")} aria-hidden="true"><polygon points="110,8 205,75 110,142 15,75" /><polygon points="110,29 176,75 110,121 44,75" /><path d="M110 8V142M15 75H205" /></svg>{timer}{caption}{task}
      </div>}

      {style === "candle-time" && <div className="focus-timer-face focus-timer-candle">
        {caption}<div className="focus-candle-scene" aria-hidden><i className={cn("focus-candle-flame", running && "is-flickering")} /><div className="focus-candle-wick" /><div className="focus-candle-body"><i style={{ height: `${remaining}%` }} /></div><span className="focus-candle-glow" /></div>{timer}{task}
      </div>}

      {style === "hourglass" && <div className="focus-timer-face focus-timer-hourglass">
        {caption}<svg viewBox="0 0 100 130" aria-hidden className={cn("focus-hourglass-svg", running && "is-running")}><path d="M20 8H80M20 122H80M25 12C25 42 42 47 50 65C58 47 75 42 75 12M25 118C25 88 42 83 50 65C58 83 75 88 75 118" /><path d="M31 20H69L50 58Z" className="focus-hourglass-top" style={{ opacity: remaining / 100 }} /><path d="M31 110H69L50 72Z" className="focus-hourglass-bottom" style={{ opacity: progress / 100 }} /></svg>{timer}{task}
      </div>}

      {style === "dot-matrix" && <div className="focus-timer-face focus-timer-dot-matrix">
        {caption}<div className="focus-dot-time">{timer}</div><div className="focus-dot-track" aria-hidden>{Array.from({ length: 30 }, (_, index) => <i key={index} className={index < Math.round(progress / 100 * 30) ? "is-active" : ""} />)}</div>{task}
      </div>}

      {style === "editorial-clock" && <div className="focus-timer-face focus-timer-editorial">
        <span className="focus-editorial-kicker">TIME REMAINING</span>{timer}<div className="focus-editorial-rule"><i style={{ width: `${progress}%` }} /></div>{caption}{task}
      </div>}

      {style === "timeline" && <div className="focus-timer-face focus-timer-timeline">
        {caption}{timer}<div className="focus-timeline-track" aria-hidden>{Array.from({ length: 13 }, (_, index) => <i key={index} className={index / 12 * 100 <= progress ? "is-active" : ""} />)}</div><div className="focus-timer-meta"><span>0%</span><span>{Math.round(progress)}%</span><span>100%</span></div>{task}
      </div>}

      {style === "capsule-flow" && <div className="focus-timer-face focus-timer-capsule">
        {caption}{timer}<div className="focus-capsule-track"><i style={{ width: `${progress}%` }} /><b style={{ left: `${progress}%` }} /></div>{task}
      </div>}

      {style === "radial-clock" && <div className="focus-timer-face focus-timer-radial">
        <svg viewBox="0 0 240 240" aria-hidden className="focus-radial-svg">{Array.from({ length: 60 }, (_, index) => <line key={index} x1="120" y1="7" x2="120" y2={index % 5 === 0 ? "19" : "13"} transform={`rotate(${index * 6} 120 120)`} className={index / 60 * 100 <= progress ? "is-active" : ""} />)}<circle cx="120" cy="120" r="91" className="focus-radial-track" /><circle cx="120" cy="120" r="91" className="focus-radial-progress" style={{ strokeDashoffset: 571.8 * (1 - progress / 100) }} /></svg><div className="focus-timer-center">{caption}{timer}{task}</div>
      </div>}

      {style === "split-flip" && <div className="focus-timer-face focus-timer-split-flip">
        {caption}<div key={time} className={cn("focus-split-units", running && "is-ticking")}>{parts.map((part, index) => <div key={index}><span>{part}</span><small>{["HRS", "MIN", "SEC"][index]}</small></div>)}</div>{days && <small className="focus-timer-days">{days}d</small>}{task}
      </div>}

      {style === "digital-classic" && <div className="focus-timer-face focus-timer-digital-classic">
        {caption}<div className="focus-classic-screen">{timer}</div><div className="focus-classic-leds"><i style={{ width: `${progress}%` }} /></div>{task}
      </div>}

      {style === "flip-clock" && <div className="focus-timer-face focus-timer-flip-clock">
        {caption}<div key={time} className={cn("focus-flip-units", running && "is-ticking")}>{parts.map((part, index) => <div key={index}><span>{part}</span><small>{["HOUR", "MIN", "SEC"][index]}</small></div>)}</div>{days && <small className="focus-timer-days">{days}d</small>}{task}
      </div>}
    </div>
  );
}

export function FocusTimerStylePreview({ style }: { style: TimerStyle }) {
  return <span className={`focus-timer-style-preview focus-timer-style-preview--${style}`} aria-hidden="true">
    <i /><b>25:00</b><em />
  </span>;
}
