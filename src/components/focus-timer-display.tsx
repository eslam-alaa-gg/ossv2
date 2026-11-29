"use client";

import type { TimerStyle } from "@/lib/focus";
import { cn } from "@/components/ui";

type FocusTimerDisplayProps = {
  style: TimerStyle;
  time: string;
  label: string;
  percent: number;
  phase: "idle" | "running" | "paused";
  reducedMotion?: boolean;
};

const clamp = (value: number) => Math.max(0, Math.min(100, value));
const segment = (value: number, start: number, end: number) => clamp(((value - start) / (end - start)) * 100);

function timeParts(value: string) {
  const clean = value.replace(/^\d+d\s+/, "");
  const parts = clean.split(":");
  return parts.length >= 3 ? parts.slice(-3) : ["00", parts[0] ?? "00", parts[1] ?? "00"];
}

function PreviewArt({ style }: { style: TimerStyle }) {
  return <span className={`focus-timer-style-preview focus-timer-style-preview--${style}`} aria-hidden="true"><i /><b /><em /></span>;
}

export function FocusTimerDisplay({ style, time, label, percent, phase, reducedMotion = false }: FocusTimerDisplayProps) {
  const progress = clamp(percent);
  const p = progress / 100;
  const remaining = 100 - progress;
  const sandUpperScale = Math.sqrt(1 - p);
  const sandLowerScale = Math.sqrt(p);
  const parts = timeParts(time);
  const days = time.match(/^(\d+)d\s+/)?.[1];
  const running = phase === "running" && !reducedMotion;
  const treeRoots = 12 + segment(progress, 0, 34) * 0.88;
  const treeTrunk = segment(progress, 0, 62);
  const treeBranches = segment(progress, 28, 76);
  const treeLeaves = segment(progress, 62, 100);
  const timer = <p role="timer" aria-live="off" className="focus-timer-value tabular-nums whitespace-nowrap">{time}</p>;
  const caption = <p className="focus-timer-caption">{label}</p>;

  return (
    <div className={cn("focus-timer-glass", reducedMotion && "focus-timer-static")} data-timer-style={style} data-phase={phase}>
      {style === "ring" && <div className="focus-timer-face focus-face-ring">
        <svg viewBox="0 0 240 240" aria-hidden className="focus-ring-art"><circle cx="120" cy="120" r="103" className="focus-ring-track" /><circle cx="120" cy="120" r="103" className="focus-ring-value" pathLength="100" style={{ strokeDashoffset: 100 - progress }} /></svg>
        <div className="focus-ring-center">{caption}{timer}</div>
      </div>}

      {style === "digital" && <div className="focus-timer-face focus-face-digital">
        <div className="focus-digital-top"><span>SESSION</span><span>{Math.round(progress)}%</span></div>
        <div className="focus-digital-screen">{timer}<span className="focus-digital-colon" /></div>
        <div className="focus-digital-segments"><i style={{ width: `${progress}%` }} /></div>{caption}
      </div>}

      {style === "minimal" && <div className="focus-timer-face focus-face-minimal">
        <span className="focus-minimal-index">{String(Math.round(progress)).padStart(2, "0")} / 100</span>{timer}{caption}
        <div className="focus-minimal-markers">{Array.from({ length: 5 }, (_, i) => <i key={i} className={progress >= (i + 1) * 20 ? "is-lit" : ""} />)}</div>
      </div>}

      {style === "bar" && <div className="focus-timer-face focus-face-bar">
        {caption}{timer}<div className="focus-bar-vessel"><i style={{ width: `${progress}%` }} /></div>
        <div className="focus-bar-labels"><span>START</span><span>{Math.round(progress)}% COMPLETE</span><span>END</span></div>
      </div>}

      {style === "growing-tree" && <div className="focus-timer-face focus-face-tree">
        {caption}
        <svg viewBox="0 0 220 174" className="focus-tree-art" aria-hidden="true">
          <defs><linearGradient id="tree-trunk" x1="0" x2="1"><stop offset="0" stopColor="#8a6547" /><stop offset=".5" stopColor="#c59a6b" /><stop offset="1" stopColor="#73533c" /></linearGradient></defs>
          <path d="M12 132H208" className="focus-tree-soil" />
          <path d="M110 132 C92 145 82 151 67 164 M110 132 C126 145 140 151 155 164 M110 132 C101 145 98 153 96 166 M110 132 C120 143 124 153 126 166" className="focus-tree-root" pathLength="100" style={{ strokeDasharray: 100, strokeDashoffset: 100 - treeRoots }} />
          <path d="M110 132 C108 108 112 84 110 48" className="focus-tree-trunk" pathLength="100" style={{ strokeDasharray: 100, strokeDashoffset: 100 - treeTrunk }} />
          <path d="M110 91 C94 82 83 69 72 53 M111 82 C128 70 139 57 150 42 M110 106 C91 102 78 92 65 79 M111 101 C131 94 146 82 158 67" className="focus-tree-branch" pathLength="100" style={{ strokeDasharray: 100, strokeDashoffset: 100 - treeBranches }} />
          {[[72,53],[150,42],[65,79],[158,67],[91,68],[130,57],[110,40],[84,45],[143,31],[57,68],[169,57],[108,25]].map(([x,y],i) => <circle key={i} cx={x} cy={y} r={i%3===0?8:6} className="focus-tree-leaf" style={{ opacity: treeLeaves/100, transform: `scale(${.45 + treeLeaves/180})`, transformOrigin: `${x}px ${y}px` }} />)}
          <circle cx="110" cy="126" r="4" className="focus-tree-seed" />
          <ellipse cx="110" cy="133" rx="39" ry="4" className="focus-tree-ground" />
        </svg>
        {timer}<div className="focus-tree-progress"><i style={{ width: `${progress}%` }} /></div>
      </div>}

      {style === "session-blocks" && <div className="focus-timer-face focus-face-blocks">
        {caption}{timer}<div className="focus-blocks-grid">{Array.from({ length: 12 }, (_, i) => <span key={i} className={progress >= (i + 1) / 12 * 100 ? "is-filled" : ""}><i /></span>)}</div>
        <small>{Math.round(progress)}% OF THE SESSION BUILT</small>
      </div>}

      {style === "morph" && <div className="focus-timer-face focus-face-morph">
        <div className={cn("focus-morph-shape", running && "is-running")} style={{ transform: `scale(${.82 + p*.22}) rotate(${progress*.7}deg)` }}><span>{Math.round(remaining)}<small>%</small></span></div>{timer}{caption}
      </div>}

      {style === "origami" && <div className="focus-timer-face focus-face-origami">
        <div className="focus-paper-art" aria-hidden><i /><b /><em /></div>{timer}{caption}
        <div className="focus-paper-folds"><span style={{ transform: `scaleX(${p})` }} /><span style={{ transform: `scaleX(${1-p})` }} /></div>
      </div>}

      {style === "particle-flow" && <div className="focus-timer-face focus-face-particles">
        {caption}{timer}
        <svg viewBox="0 0 300 92" className="focus-particle-art" aria-hidden="true"><path d="M10 48 C70 5 100 90 150 46 S230 5 290 48" className="focus-particle-path" />
          {Array.from({ length: 24 }, (_, i) => { const x = 12 + i * 12; const y = 46 + Math.sin(i * .55) * 25; return <circle key={i} cx={x} cy={y} r={i%4===0?3:2} className={i/23 <= p ? "is-passed" : ""} />; })}
        </svg><span className="focus-particle-count">{Math.round(progress)}% FLOW</span>
      </div>}

      {style === "journey-timer" && <div className="focus-timer-face focus-face-journey">
        {caption}{timer}<svg viewBox="0 0 300 112" className="focus-journey-art" aria-hidden="true"><path d="M18 86 C48 86 48 26 82 26 H125 C158 26 150 88 185 88 H282" className="focus-journey-road" /><path d="M18 86 C48 86 48 26 82 26 H125 C158 26 150 88 185 88 H282" className="focus-journey-progress" pathLength="100" style={{ strokeDasharray: 100, strokeDashoffset: 100-progress }} /><circle cx={18 + p*264} cy={86 - Math.sin(p*Math.PI)*60} r="7" className="focus-journey-marker" /></svg>
        <span className="focus-journey-status">{progress < 35 ? "SETTING OUT" : progress < 75 ? "ON THE WAY" : "NEAR THE GOAL"}</span>
      </div>}

      {style === "geometric-timer" && <div className="focus-timer-face focus-face-geometric">
        <svg viewBox="0 0 220 150" className="focus-geometric-art" aria-hidden="true"><polygon points="110,8 202,75 110,142 18,75" className="focus-geo-outer" /><polygon points="110,30 172,75 110,120 48,75" className="focus-geo-inner" style={{ transform: `scale(${.5+p*.5})`, transformOrigin: "110px 75px" }} /><path d="M110 8V142M18 75H202M45 28L175 122M175 28L45 122" className="focus-geo-lines" /></svg>{timer}{caption}
      </div>}

      {style === "candle-time" && <div className="focus-timer-face focus-face-candle">
        {caption}<div className="focus-candle-scene"><span className={cn("focus-candle-flame", running && "is-flickering")} /><i className="focus-candle-wick" /><div className="focus-candle-wax"><span style={{ height: `${remaining}%` }} /></div><b className="focus-candle-pool" /></div>{timer}
        <small>{Math.round(remaining)}% OF THE CANDLE REMAINS</small>
      </div>}

      {style === "hourglass" && <div className="focus-timer-face focus-face-hourglass">
        {caption}<svg viewBox="0 0 120 150" className="focus-hourglass-art" aria-hidden="true">
          <defs><linearGradient id="sand-gold" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f8df9a" /><stop offset="1" stopColor="#c99a4b" /></linearGradient></defs>
          <path d="M22 8H98 M22 142H98 M28 12 C28 48 48 52 60 75 C72 52 92 48 92 12 M28 138 C28 102 48 98 60 75 C72 98 92 102 92 138" className="focus-hourglass-frame" />
          <path d={`M${60-32*sandUpperScale} ${75-63*sandUpperScale} L${60+32*sandUpperScale} ${75-63*sandUpperScale} L60 75 Z`} fill="url(#sand-gold)" className="focus-hourglass-upper" />
          <path d={`M60 75 L${60-32*sandLowerScale} ${75+63*sandLowerScale} L${60+32*sandLowerScale} ${75+63*sandLowerScale} Z`} fill="url(#sand-gold)" className="focus-hourglass-lower" />
          {running && progress < 100 && <path d="M60 72V88" className="focus-hourglass-stream" />}
          <path d="M60 75L60 80" className="focus-hourglass-neck" />
        </svg>
        {timer}<div className="focus-hourglass-readout"><span>TOP {Math.round(remaining)}%</span><span>BOTTOM {Math.round(progress)}%</span></div>
      </div>}

      {style === "dot-matrix" && <div className="focus-timer-face focus-face-dotmatrix">
        {caption}<div className="focus-dot-digits">{timer}</div><div className="focus-dot-field">{Array.from({ length: 60 }, (_, i) => <i key={i} className={i < Math.round(progress/100*60) ? "is-lit" : ""} />)}</div>
      </div>}

      {style === "editorial-clock" && <div className="focus-timer-face focus-face-editorial">
        <span className="focus-editorial-kicker">TIME / REMAINING</span><div className="focus-editorial-time">{timer}</div><div className="focus-editorial-bottom"><span>{caption}</span><strong>{String(Math.round(progress)).padStart(2,"0")}%</strong></div><div className="focus-editorial-rule"><i style={{ width: `${progress}%` }} /></div>
      </div>}

      {style === "timeline" && <div className="focus-timer-face focus-face-timeline">
        {caption}{timer}<div className="focus-timeline-axis"><div className="focus-timeline-fill" style={{ width: `${progress}%` }} />{Array.from({ length: 21 }, (_, i) => <i key={i} className={i/20*100 <= progress ? "is-passed" : ""} />)}<b style={{ left: `${progress}%` }} /></div><div className="focus-timeline-labels"><span>00:00</span><span>{Math.round(progress)}%</span><span>END</span></div>
      </div>}

      {style === "capsule-flow" && <div className="focus-timer-face focus-face-capsule">
        {caption}{timer}<div className="focus-capsule-vessel">{Array.from({ length: 8 }, (_, i) => <span key={i} className={progress >= (i+1)*12.5 ? "is-filled" : ""}><i /></span>)}</div><small>{Math.round(progress)} / 100 UNITS</small>
      </div>}

      {style === "radial-clock" && <div className="focus-timer-face focus-face-radial">
        <svg viewBox="0 0 240 240" className="focus-radial-art" aria-hidden="true">{Array.from({ length: 60 }, (_, i) => <line key={i} x1="120" y1="9" x2="120" y2={i%5===0?24:17} transform={`rotate(${i*6} 120 120)`} className={i/60*100 <= progress ? "is-lit" : ""} />)}<circle cx="120" cy="120" r="88" className="focus-radial-orbit" /><circle cx="120" cy="120" r="88" className="focus-radial-sweep" pathLength="100" style={{ strokeDasharray: 100, strokeDashoffset: 100-progress }} /></svg><div className="focus-radial-center">{timer}{caption}</div>
      </div>}

      {style === "split-flip" && <div className="focus-timer-face focus-face-split">
        {caption}<div className="focus-split-units">{parts.map((part, i) => <div key={i}><span>{part}</span><small>{["HRS","MIN","SEC"][i]}</small></div>)}</div>{days && <small>{days} DAYS</small>}<div className="focus-split-divider"><i style={{ width: `${progress}%` }} /></div>
      </div>}

      {style === "digital-classic" && <div className="focus-timer-face focus-face-classic">
        <div className="focus-classic-brand">CHRONO / 01</div><div className="focus-classic-display">{timer}</div><div className="focus-classic-meter">{Array.from({ length: 20 }, (_, i) => <i key={i} className={i/20*100 <= progress ? "is-lit" : ""} />)}</div><span>{caption}</span>
      </div>}

      {style === "flip-clock" && <div className="focus-timer-face focus-face-flip">
        {caption}<div className="focus-flip-units">{parts.map((part, i) => <div key={i}><span>{part}</span><small>{["HOUR","MIN","SEC"][i]}</small></div>)}</div>{days && <small>{days}d</small>}<div className="focus-flip-footer"><span>SESSION PROGRESS</span><b>{Math.round(progress)}%</b></div>
      </div>}
    </div>
  );
}

export function FocusTimerStylePreview({ style }: { style: TimerStyle }) {
  return <span className={`focus-timer-style-preview focus-timer-style-preview--${style}`} aria-hidden="true"><i /><b /><em /></span>;
}
