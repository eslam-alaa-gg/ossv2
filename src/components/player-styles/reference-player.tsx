"use client";
/* eslint-disable @next/next/no-img-element */
import { ExternalLink, FastForward, Music2, Pause, Play, Rewind } from "lucide-react";
import { cn } from "@/components/ui";
import { clamp01, formatSeconds, seekPositionMs, usePlayerStrings, type StyledPlayerPayload } from "./shared";

/**
 * Style Three — Reference-inspired minimal now-playing card (reference image 3).
 * iOS "Now Playing" composition: square artwork thumbnail with title/artist,
 * a thin progress bar flanked by elapsed and remaining time, and a centred
 * transport row of rewind / play / fast-forward with an output-style action.
 * This style follows the app theme (light frosted card in light mode, dark
 * glass in dark mode) using the existing design-system tokens.
 */
export function ReferencePlayer({
  provider, title, artist, artwork, playing = false, hasTrack = true, positionMs = 0, durationMs = 0,
  canControl = true, busy = false, statusHint,
  onToggle, onPrevious, onNext, onSeek, externalHref, trailing, className,
}: StyledPlayerPayload) {
  const { ar, nothingPlaying, nowPlaying, paused, play, pause, previousTrack, nextTrack, playbackPosition, idleHint, openOnProvider, providerMeta } = usePlayerStrings();
  const { name: providerName, Icon } = providerMeta(provider);
  const progress = durationMs > 0 ? clamp01(positionMs / durationMs) : 0;
  const seekable = !!onSeek && canControl && durationMs > 0 && hasTrack;
  const remaining = Math.max(0, durationMs - positionMs);

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!seekable || !onSeek) return;
    onSeek(seekPositionMs(e.currentTarget, e.clientX, durationMs));
  };

  return (
    <section
      className={cn("mpl-player mpl-ref", className)}
      data-playing={playing && hasTrack ? "true" : "false"}
      aria-label={`${providerName} ${ar ? "مشغل الموسيقى" : "music player"}`}
    >
      <div className="mpl-ref-head">
        <span className="mpl-ref-art" aria-hidden="true">
          {hasTrack && artwork ? <img src={artwork} alt="" className="size-full object-cover" /> : <Music2 className="size-6 text-faint" />}
        </span>
        <div className="mpl-ref-titles">
          <p className="mpl-ref-provider">
            <Icon aria-hidden />
            <span>{providerName}{hasTrack ? ` · ${playing ? nowPlaying : paused}` : ""}</span>
          </p>
          <p className="mpl-ref-title">{hasTrack && title ? title : nothingPlaying}</p>
          <p className="mpl-ref-artist">{hasTrack ? artist || "" : statusHint || idleHint(providerName)}</p>
        </div>
        {trailing && (
          <div className="mpl-ref-trail">{trailing}</div>
        )}
      </div>

      <div className="mpl-ref-progress">
        <span className="tabular-nums">{formatSeconds(positionMs / 1000)}</span>
        <div
          className="mpl-ref-bar"
          data-interactive={seekable ? "true" : "false"}
          onClick={handleSeek}
          role={seekable ? "slider" : undefined}
          tabIndex={seekable ? 0 : undefined}
          aria-label={playbackPosition}
          aria-valuemin={0}
          aria-valuemax={hasTrack ? durationMs : 0}
          aria-valuenow={Math.round(positionMs)}
          onKeyDown={(e) => {
            if (!seekable || !onSeek) return;
            if (e.key === "ArrowRight") { e.preventDefault(); onSeek(Math.min(durationMs, positionMs + 5000)); }
            if (e.key === "ArrowLeft") { e.preventDefault(); onSeek(Math.max(0, positionMs - 5000)); }
          }}
        >
          <span className="mpl-ref-track" aria-hidden="true" />
          <span className="mpl-ref-fill" aria-hidden="true" style={{ width: `${progress * 100}%` }} />
        </div>
        <span className="tabular-nums">-{formatSeconds(remaining / 1000)}</span>
      </div>

      <div className="mpl-ref-controls">
        {onPrevious && (
          <button type="button" className="mpl-ref-btn" onClick={onPrevious} disabled={busy || !canControl || !hasTrack} aria-label={previousTrack}>
            <Rewind className="size-6" fill="currentColor" strokeWidth={1} aria-hidden />
          </button>
        )}
        {onToggle && (
          <button
            type="button"
            className="mpl-ref-main"
            onClick={onToggle}
            disabled={busy || !canControl}
            aria-label={playing ? pause : play}
            title={canControl ? undefined : ar ? "تحكم التشغيل غير متاح" : "Playback control unavailable"}
          >
            {playing ? <Pause className="size-9" fill="currentColor" strokeWidth={1} aria-hidden /> : <Play className="size-9" fill="currentColor" strokeWidth={1} aria-hidden />}
          </button>
        )}
        {onNext && (
          <button type="button" className="mpl-ref-btn" onClick={onNext} disabled={busy || !canControl || !hasTrack} aria-label={nextTrack}>
            <FastForward className="size-6" fill="currentColor" strokeWidth={1} aria-hidden />
          </button>
        )}
        {(externalHref) && (
          <a className="mpl-ref-output" href={externalHref} target="_blank" rel="noreferrer noopener" aria-label={openOnProvider(providerName)}>
            <ExternalLink className="size-5" aria-hidden />
          </a>
        )}
      </div>
    </section>
  );
}
