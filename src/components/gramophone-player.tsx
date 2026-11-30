"use client";

import { Disc3, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";

export type GramophonePlayerProps = {
  provider: "YouTube Music" | "Spotify" | "Audius" | "Music Detection";
  title?: string | null;
  artist?: string | null;
  artwork?: string | null;
  playing?: boolean;
  compact?: boolean;
  progress?: number;
  duration?: number;
  volume?: number;
  muted?: boolean;
  onToggle?: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  onSeek?: (value: number) => void;
  onVolumeChange?: (value: number) => void;
  onToggleMute?: () => void;
  onOpen?: () => void;
};

const formatTime = (value: number) => {
  const seconds = Math.max(0, Math.floor(value || 0));
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
};

export function GramophonePlayer({
  provider, title, artist, artwork, playing = false, compact = false,
  progress = 0, duration = 0, volume, muted, onToggle, onPrevious, onNext,
  onSeek, onVolumeChange, onToggleMute, onOpen,
}: GramophonePlayerProps) {
  const hasTrack = !!title;
  const progressSeconds = progress > 1000 ? progress / 1000 : progress;
  const durationSeconds = duration > 1000 ? duration / 1000 : duration;
  return (
    <section className={"gramophone-player relative isolate w-full overflow-hidden text-white " + (compact ? "gramophone-compact" : "")} aria-label={provider + " music player"} data-playing={playing ? "true" : "false"}>
      <style>{`
        .gramophone-player{--gp-glass:rgba(29,27,29,.68);min-height:clamp(180px,22vw,280px);border:1px solid rgba(255,255,255,.19);border-radius:28px;background:linear-gradient(115deg,rgba(255,255,255,.12),transparent 40%),var(--gp-glass);box-shadow:0 22px 55px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.14);backdrop-filter:blur(28px);-webkit-backdrop-filter:blur(28px);padding:clamp(18px,3vw,34px)}
        .gramophone-player .gp-copy{position:relative;z-index:3;display:flex;min-width:0;height:100%;flex-direction:column;justify-content:space-between;gap:14px;padding-right:42%}
        .gramophone-player .gp-provider{font-size:clamp(11px,1.3vw,15px);letter-spacing:.035em;color:rgba(255,255,255,.68)}
        .gramophone-player .gp-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:clamp(19px,2.2vw,30px);font-weight:600;line-height:1.12;letter-spacing:-.025em}
        .gramophone-player .gp-artist{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:7px;color:rgba(255,255,255,.64);font-size:clamp(12px,1.35vw,16px)}
        .gramophone-player .gp-deck{position:absolute;z-index:2;top:50%;right:9%;width:min(39%,240px);aspect-ratio:1;transform:translateY(-50%);border-radius:50%;background:radial-gradient(circle,#111 0 34%,#090909 35% 38%,#151515 39% 42%,#070707 43% 100%);box-shadow:0 16px 28px rgba(0,0,0,.55),inset 0 1px 7px rgba(255,255,255,.14)}
        .gramophone-player .gp-record{position:absolute;inset:0;border-radius:50%;background:repeating-radial-gradient(circle at center,rgba(255,255,255,.075) 0 1px,rgba(0,0,0,0) 1px 5px),radial-gradient(circle,#252525 0 39%,#080808 40% 100%);animation:gp-spin 3.6s linear infinite;animation-play-state:paused}
        .gramophone-player[data-playing="true"] .gp-record{animation-play-state:running}
        .gramophone-player .gp-art{position:absolute;inset:27%;overflow:hidden;border-radius:50%;background:#272727;box-shadow:0 0 0 5px #101010,0 0 0 7px rgba(255,255,255,.09)}
        .gramophone-player .gp-art img{width:100%;height:100%;object-fit:cover}
        .gramophone-player .gp-tonearm{position:absolute;z-index:4;top:9%;right:7%;width:39%;height:13%;transform-origin:90% 50%;transform:rotate(-7deg);transition:transform .72s cubic-bezier(.2,.8,.2,1)}
        .gramophone-player[data-playing="true"] .gp-tonearm{transform:rotate(24deg)}
        .gramophone-player .gp-arm{position:absolute;right:6%;top:45%;width:88%;height:5px;border-radius:8px;background:linear-gradient(180deg,#d8d5cf,#55545a 45%,#18181a);transform:rotate(112deg);transform-origin:right center;box-shadow:0 2px 4px #000}
        .gramophone-player .gp-head{position:absolute;right:0;top:4%;width:27px;height:31px;border-radius:7px 7px 4px 4px;background:linear-gradient(110deg,#414148,#101014);box-shadow:0 3px 8px #000}
        .gramophone-player .gp-controls{position:relative;z-index:5;display:flex;align-items:center;gap:8px;margin-top:14px}
        .gramophone-player .gp-button{display:grid;place-items:center;min-width:34px;min-height:34px;border:1px solid rgba(255,255,255,.17);border-radius:50%;background:rgba(255,255,255,.09);color:white;transition:background .2s,transform .2s}
        .gramophone-player .gp-button:hover{background:rgba(255,255,255,.19);transform:translateY(-1px)}
        .gramophone-player .gp-button:focus-visible{outline:2px solid white;outline-offset:3px}
        .gramophone-player .gp-button-main{width:42px;height:42px;background:rgba(255,255,255,.94);color:#171717}
        .gramophone-player .gp-progress{position:relative;z-index:5;display:flex;align-items:center;gap:8px;margin-top:10px;color:rgba(255,255,255,.55);font-size:10px;font-variant-numeric:tabular-nums}
        .gramophone-player input[type=range]{min-width:0;accent-color:white}
        .gramophone-player .gp-progress input{flex:1}
        .gramophone-player .gp-volume{position:absolute;z-index:5;right:18px;bottom:16px;display:flex;align-items:center;gap:7px}
        .gramophone-compact{min-height:174px;padding:17px;border-radius:22px}
        .gramophone-compact .gp-copy{padding-right:43%}
        .gramophone-compact .gp-deck{right:6%;width:39%}
        .gramophone-compact .gp-title{font-size:clamp(16px,4vw,21px)}
        .gramophone-compact .gp-provider{font-size:10px}
        .gramophone-compact .gp-artist{font-size:11px}
        @keyframes gp-spin{to{transform:rotate(360deg)}}
        @media(max-width:420px){.gramophone-player{min-height:168px;padding:15px;border-radius:20px}.gramophone-player .gp-copy{padding-right:43%}.gramophone-player .gp-deck{right:5%;width:40%}.gramophone-player .gp-tonearm{right:3%;width:40%}.gramophone-player .gp-title{font-size:17px}.gramophone-player .gp-provider{font-size:10px}.gramophone-player .gp-artist{font-size:11px}.gramophone-player .gp-controls{gap:5px;margin-top:9px}.gramophone-player .gp-button{min-width:30px;min-height:30px}.gramophone-player .gp-button-main{width:36px;height:36px}}
        @media(prefers-reduced-motion:reduce){.gramophone-player .gp-record{animation:none!important}.gramophone-player .gp-tonearm,.gramophone-player .gp-button{transition:none!important}}
      `}</style>
      <div className="gp-copy">
        <div className="gp-provider">{provider}</div>
        <div className="min-w-0">
          <p className="gp-title">{title || "Nothing playing"}</p>
          <p className="gp-artist">{artist || (hasTrack ? " " : "Choose a track to begin")}</p>
          {(onToggle || onPrevious || onNext) && <div className="gp-controls">
            {onPrevious && <button type="button" className="gp-button" onClick={onPrevious} aria-label="Previous track"><SkipBack size={15}/></button>}
            {onToggle && <button type="button" className="gp-button gp-button-main" onClick={onToggle} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause size={18}/> : <Play size={18}/>}</button>}
            {onNext && <button type="button" className="gp-button" onClick={onNext} aria-label="Next track"><SkipForward size={15}/></button>}
          </div>}
          {durationSeconds > 0 && onSeek && <div className="gp-progress"><span>{formatTime(progressSeconds)}</span><input type="range" min={0} max={durationSeconds} value={Math.min(progressSeconds,durationSeconds)} onChange={e=>onSeek(Number(e.target.value))} aria-label="Track progress"/><span>{formatTime(durationSeconds)}</span></div>}
        </div>
      </div>
      <div className="gp-deck" aria-hidden="true"><div className="gp-record"/><div className="gp-art">{artwork ? <img src={artwork} alt=""/> : <Disc3 className="h-full w-full p-5 text-white/35"/>}</div></div>
      <div className="gp-tonearm" aria-hidden="true"><div className="gp-arm"/><div className="gp-head"/></div>
      {onVolumeChange && typeof volume === "number" && <div className="gp-volume"><button type="button" className="gp-button" onClick={onToggleMute} aria-label={muted ? "Unmute" : "Mute"}>{muted ? <VolumeX size={14}/> : <Volume2 size={14}/>}</button><input type="range" min={0} max={100} value={muted ? 0 : volume} onChange={e=>onVolumeChange(Number(e.target.value))} aria-label="Volume" className="w-16"/></div>}
      {onOpen && <button type="button" onClick={onOpen} className="absolute inset-0 z-[1] cursor-pointer" aria-label={"Open " + provider + " music"} />}
    </section>
  );
}
