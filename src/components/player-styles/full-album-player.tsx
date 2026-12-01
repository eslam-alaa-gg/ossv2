"use client";
/* eslint-disable @next/next/no-img-element */
import { Check, Pause, Play, Shuffle, SkipBack, SkipForward } from "lucide-react";
import { useApp } from "@/components/providers";
import { cn } from "@/components/ui";
import { Artwork, ProviderIdentity, clamp01, seekPositionMs, usePlayerStrings, type StyledPlayerPayload } from "./shared";

/**
 * Style One — Full Album Art.
 * The artwork is the entire player backdrop (reference image 1): dark readability
 * gradients, provider identity top-left, device/status pill top-right, title and
 * artist mid-left, a large rounded play control right, and a bottom transport row
 * with the signature squiggle progress line.
 */
export function FullAlbumPlayer({
  provider, title, artist, album, artwork, playing = false, hasTrack = true, positionMs = 0, durationMs = 0,
  canControl = true, busy = false, deviceName, shuffle = null, statusHint,
  onToggle, onPrevious, onNext, onSeek, externalHref, trailing, className,
}: StyledPlayerPayload) {
  const { ar, nothingPlaying, paused, nowPlaying, play, pause, previousTrack, nextTrack, playbackPosition, openOnProvider, idleHint, providerMeta } = usePlayerStrings();
  const { t } = useApp();
  const { name: providerName } = providerMeta(provider);
  const progress = durationMs > 0 ? clamp01(positionMs / durationMs) : 0;
  const seekable = !!onSeek && canControl && durationMs > 0 && hasTrack;
  const status = deviceName?.trim() ? deviceName.trim() : hasTrack ? (playing ? nowPlaying : paused) : ar ? "في الانتظار" : "Waiting";

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!seekable || !onSeek) return;
    onSeek(seekPositionMs(e.currentTarget, e.clientX, durationMs));
  };

  return (
    <section
      className={cn("mpl-player mpl-album", className)}
      data-playing={playing && hasTrack ? "true" : "false"}
      aria-label={`${providerName} ${ar ? "مشغل الموسيقى" : "music player"}`}
    >
      <div className="mpl-album-bg" aria-hidden="true">
        {hasTrack && artwork ? (
          <img src={artwork} alt="" className="size-full object-cover" />
        ) : (
          <div className="mpl-album-fallback">
            <Artwork src={null} alt="" fallbackClassName="mpl-album-fallback-art" />
          </div>
        )}
      </div>
      <div className="mpl-album-sheen" aria-hidden="true" />

      <div className="mpl-album-body">
        <div className="mpl-album-top">
          <ProviderIdentity provider={provider} />
          <span className="mpl-status">
            <span className="mpl-dot" aria-hidden="true" />
            <span>{status}</span>
          </span>
        </div>

        <div className="mpl-album-mid">
          <div className="mpl-album-meta">
            <p className="mpl-album-title">{hasTrack && title ? title : nothingPlaying}</p>
            <p className="mpl-album-artist">
              {hasTrack ? artist || album || "" : statusHint || idleHint(providerName)}
            </p>
          </div>
          {onToggle && (
            <button
              type="button"
              className="mpl-main mpl-album-main"
              onClick={onToggle}
              disabled={busy || !canControl}
              aria-label={playing ? pause : play}
              title={canControl ? undefined : ar ? "تحكم التشغيل غير متاح" : "Playback control unavailable"}
            >
              {playing ? <Pause className="size-6" aria-hidden /> : <Play className="size-6" aria-hidden />}
            </button>
          )}
        </div>

        <div className="mpl-album-foot">
          {onPrevious && (
            <button type="button" className="mpl-btn size-9 shrink-0" onClick={onPrevious} disabled={busy || !canControl || !hasTrack} aria-label={previousTrack}>
              <SkipBack className="size-4" aria-hidden />
            </button>
          )}
          <div
            className="mpl-wave"
            data-interactive={seekable ? "true" : "false"}
            onClick={handleSeek}
            role={seekable ? "slider" : undefined}
            tabIndex={seekable ? 0 : undefined}
            aria-label={playbackPosition}
            aria-valuemin={0}
            aria-valuemax={hasTrack ? durationMs : 0}
            aria-valuenow={Math.round(positionMs)}
            aria-valuetext={hasTrack && durationMs > 0 ? `${Math.round(progress * 100)}%` : undefined}
            onKeyDown={(e) => {
              if (!seekable || !onSeek) return;
              if (e.key === "ArrowRight") { e.preventDefault(); onSeek(Math.min(durationMs, positionMs + 5000)); }
              if (e.key === "ArrowLeft") { e.preventDefault(); onSeek(Math.max(0, positionMs - 5000)); }
            }}
          >
            <span className="mpl-wave-line" aria-hidden="true" />
            <span className="mpl-wave-fill" aria-hidden="true" style={{ width: `${progress * 100}%` }} />
          </div>
          {onNext && (
            <button type="button" className="mpl-btn size-9 shrink-0" onClick={onNext} disabled={busy || !canControl || !hasTrack} aria-label={nextTrack}>
              <SkipForward className="size-4" aria-hidden />
            </button>
          )}
          {shuffle !== null && shuffle !== undefined && (
            <span className="mpl-album-shuffle" aria-hidden="true" title={t("Shuffle")}>
              <Shuffle className={cn("size-4", shuffle ? "opacity-95" : "opacity-40")} />
            </span>
          )}
          {trailing}
          {externalHref && (
            <a className="mpl-btn size-9 shrink-0" href={externalHref} target="_blank" rel="noreferrer noopener" aria-label={openOnProvider(providerName)}>
              <Check className="size-4" aria-hidden />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
