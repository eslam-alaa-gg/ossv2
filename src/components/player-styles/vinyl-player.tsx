"use client";
/* eslint-disable @next/next/no-img-element */
import { Disc3, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { cn } from "@/components/ui";
import { clamp01, formatSeconds, seekPositionMs, usePlayerStrings, ProviderIdentity, type StyledPlayerPayload } from "./shared";

/**
 * Style Two — Vinyl Record Player (reference image 2).
 * Large grooved vinyl with the album artwork as the centre label on the right,
 * an independently animated tonearm that settles onto the record on play and
 * returns to rest on pause, provider identity top-left, artist/title lower-left.
 * Rotation and tonearm motion are pure CSS; they respect `prefers-reduced-motion`
 * and the app-wide motion toggle, and pause instantly when playback pauses.
 */
export function VinylPlayer({
  provider, title, artist, artwork, playing = false, hasTrack = true, positionMs = 0, durationMs = 0,
  canControl = true, busy = false, statusHint,
  onToggle, onPrevious, onNext, onSeek, externalHref, trailing, className,
}: StyledPlayerPayload) {
  const { ar, nothingPlaying, paused, nowPlaying, play, pause, previousTrack, nextTrack, playbackPosition, idleHint, providerMeta } = usePlayerStrings();
  const { name: providerName } = providerMeta(provider);
  const progress = durationMs > 0 ? clamp01(positionMs / durationMs) : 0;
  const seekable = !!onSeek && canControl && durationMs > 0 && hasTrack;
  const stateLabel = !hasTrack ? (ar ? "لا شيء يعمل" : "Idle") : playing ? nowPlaying : paused;

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!seekable || !onSeek) return;
    onSeek(seekPositionMs(e.currentTarget, e.clientX, durationMs));
  };

  return (
    <section
      className={cn("mpl-player mpl-vinyl", className)}
      data-playing={playing && hasTrack ? "true" : "false"}
      aria-label={`${providerName} ${ar ? "مشغل الموسيقى" : "music player"}`}
    >
      <div className="mpl-vinyl-copy">
        <div className="mpl-vinyl-top">
          <ProviderIdentity provider={provider} />
          <span className="mpl-vinyl-np">{stateLabel}</span>
        </div>

        <div className="mpl-vinyl-meta">
          <p className="mpl-vinyl-artist">{hasTrack ? artist || "" : ar ? "في الانتظار" : "Waiting"}</p>
          <p className="mpl-vinyl-title">{hasTrack && title ? title : nothingPlaying}</p>
          {!hasTrack && <p className="mpl-vinyl-hint">{statusHint || idleHint(providerName)}</p>}

          {(onToggle || onPrevious || onNext) && (
            <div className="mpl-vinyl-controls">
              {onPrevious && (
                <button type="button" className="mpl-btn size-9" onClick={onPrevious} disabled={busy || !canControl || !hasTrack} aria-label={previousTrack}>
                  <SkipBack className="size-4" aria-hidden />
                </button>
              )}
              {onToggle && (
                <button
                  type="button"
                  className="mpl-btn size-11"
                  onClick={onToggle}
                  disabled={busy || !canControl}
                  aria-label={playing ? pause : play}
                  title={canControl ? undefined : ar ? "تحكم التشغيل غير متاح" : "Playback control unavailable"}
                >
                  {playing ? <Pause className="size-5" aria-hidden /> : <Play className="size-5" aria-hidden />}
                </button>
              )}
              {onNext && (
                <button type="button" className="mpl-btn size-9" onClick={onNext} disabled={busy || !canControl || !hasTrack} aria-label={nextTrack}>
                  <SkipForward className="size-4" aria-hidden />
                </button>
              )}
              {trailing}
            </div>
          )}

          {hasTrack && durationMs > 0 && (
            <div className="mpl-vinyl-times">
              <span>{formatSeconds(positionMs / 1000)}</span>
              <div
                className="mpl-seek"
                data-interactive={seekable ? "true" : "false"}
                onClick={handleSeek}
                role={seekable ? "slider" : undefined}
                tabIndex={seekable ? 0 : undefined}
                aria-label={playbackPosition}
                aria-valuemin={0}
                aria-valuemax={durationMs}
                aria-valuenow={Math.round(positionMs)}
                onKeyDown={(e) => {
                  if (!seekable || !onSeek) return;
                  if (e.key === "ArrowRight") { e.preventDefault(); onSeek(Math.min(durationMs, positionMs + 5000)); }
                  if (e.key === "ArrowLeft") { e.preventDefault(); onSeek(Math.max(0, positionMs - 5000)); }
                }}
              >
                <span className="mpl-seek-track" aria-hidden="true" />
                <span className="mpl-seek-fill" aria-hidden="true" style={{ width: `${progress * 100}%` }} />
              </div>
              <span>-{formatSeconds(Math.max(0, durationMs - positionMs) / 1000)}</span>
            </div>
          )}
          {externalHref && (
            <a className="mpl-vinyl-open" href={externalHref} target="_blank" rel="noreferrer noopener">
              {ar ? "افتح في " + providerName : "Open in " + providerName}
            </a>
          )}
        </div>
      </div>

      <div className="mpl-vinyl-deck">
        <div className="mpl-record" aria-hidden="true">
          <span className="mpl-label">
            {hasTrack && artwork ? <img src={artwork} alt="" className="size-full object-cover" /> : (
              <span className="grid size-full place-items-center text-white/40">
                <Disc3 className="size-1/2" aria-hidden />
              </span>
            )}
          </span>
          <span className="mpl-spindle" aria-hidden="true" />
        </div>
        <div className="mpl-tonearm" aria-hidden="true">
          <div className="mpl-arm-swing">
            <span className="mpl-arm-pivot" />
            <span className="mpl-arm-stick">
              <span className="mpl-arm-head">
                <span className="mpl-arm-stylus" />
              </span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
