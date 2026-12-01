"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Shared glassmorphism music-player presentations.
 *
 * UI-only layer: every surface receives already-working playback data and
 * existing control buttons as props/children, so the playback engines, search
 * and state of every provider (Spotify, Music Detection, YouTube Music,
 * Audius) stay untouched. Switching styles re-renders presentation only —
 * no player is remounted and playback never resets.
 *
 * Styles:
 *  - "album"  Full Album Art: the artwork fills the player behind a dark scrim.
 *  - "vinyl"  Vinyl Record: spinning record + animated tonearm that drops
 *             while playing and returns to rest while paused.
 *  - "aurora" Reference-inspired frosted glass card with artwork-tinted
 *             aurora glow (fine-tuned once a reference image is provided).
 */
import { Disc3, Music2 } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { MusicPlayerStyle } from "@/lib/prefs";
import { useApp } from "./providers";
import { Card, cn } from "./ui";

export type MusicSourceId = "spotify" | "detection" | "youtube" | "audius";

const MUSIC_PROVIDER_LABELS: Record<MusicSourceId, string> = {
  spotify: "Spotify",
  detection: "Music Detection",
  youtube: "YouTube Music",
  audius: "Audius",
};

/** Single source of truth for provider display names (optionally translated). */
export const musicProviderLabel = (source: MusicSourceId, t?: (s: string) => string) => {
  const label = MUSIC_PROVIDER_LABELS[source];
  return t ? t(label) : label;
};

export const MUSIC_PLAYER_STYLE_OPTIONS: MusicPlayerStyle[] = ["classic", "album", "vinyl", "aurora"];

const MUSIC_PLAYER_STYLE_LABELS: Record<MusicPlayerStyle, string> = {
  classic: "Classic",
  album: "Album Art",
  vinyl: "Vinyl",
  aurora: "Aurora Glass",
};

export const musicPlayerStyleLabel = (style: MusicPlayerStyle) => MUSIC_PLAYER_STYLE_LABELS[style];

const fmt = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** frosted-glass provider pill; colors adapt to the surrounding surface. */
export function MusicProviderBadge({ provider, playing, dark = false, className }: { provider: string; playing?: boolean; dark?: boolean; className?: string }) {
  return (
    <span className={cn(
      "inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur-md",
      dark ? "border border-white/20 bg-black/40 text-white/85" : "border border-line bg-[var(--input)] text-muted",
      className,
    )}>
      <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", playing ? "animate-pulse bg-emerald-400" : "bg-amber-400")} />
      <span className="truncate">{provider}</span>
    </span>
  );
}

const PLAYER_CSS = `
@keyframes mpl-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.mpl-disc { animation: mpl-spin 16s linear infinite; animation-play-state: paused; }
.mpl-disc[data-playing="true"] { animation-play-state: running; }
.mpl-vinyl-grooves {
  background:
    radial-gradient(circle at 50% 50%, rgba(255,255,255,.16) 0 2.2%, rgba(0,0,0,0) 3%),
    repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,.045) 0 1.4px, rgba(255,255,255,0) 1.4px 4px),
    radial-gradient(circle at 32% 28%, rgba(255,255,255,.10), rgba(0,0,0,0) 58%),
    #14141b;
}
.mpl-tonearm { transition: transform .9s cubic-bezier(.22, 1, .36, 1); }
.mpl-aurora { filter: blur(52px) saturate(1.4); }
@media (prefers-reduced-motion: reduce) {
  .mpl-disc { animation: none; }
  .mpl-tonearm { transition: none; }
}
html[data-motion="off"] .mpl-disc { animation: none; }
html[data-motion="off"] .mpl-tonearm { transition: none; }
`;

const ART_FALLBACK = (
  <div className="grid size-full place-items-center bg-[linear-gradient(135deg,var(--g1),var(--g2))] text-white/70">
    <Music2 className="size-1/3" />
  </div>
);

/** Rotating vinyl platter with a tonearm that drops while playing. */
function VinylDisc({ artwork, playing, title }: { artwork: string | null; playing: boolean; title: string }) {
  const armAngle = playing ? 115 : 70;
  return (
    <div className="relative mx-auto aspect-square w-full">
      {/* platter */}
      <div className="absolute inset-[4%] rounded-full bg-[#0c0c11] shadow-[0_26px_70px_rgba(0,0,0,.5)] ring-1 ring-white/15">
        <div className="mpl-disc absolute inset-[9%] rounded-full" data-playing={playing ? "true" : "false"} aria-hidden>
          <div className="mpl-vinyl-grooves absolute inset-0 rounded-full" />
          <div className="absolute inset-[31%] overflow-hidden rounded-full shadow-[inset_0_0_0_2px_rgba(0,0,0,.55)]">
            {artwork ? <img src={artwork} alt="" className="size-full object-cover" /> : <div className="grid size-full place-items-center bg-[linear-gradient(135deg,var(--g1),var(--g2))] text-white/70"><Disc3 className="size-1/2" /></div>}
          </div>
        </div>
        {/* spindle (static) */}
        <div className="absolute left-1/2 top-1/2 size-[3%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-300 shadow" />
      </div>
      {/* tonearm overlay */}
      <div className="pointer-events-none absolute inset-0 z-20" aria-hidden>
        <div
          className="mpl-tonearm absolute"
          style={{ left: "62%", top: "6%", width: "66%", height: "8%", transformOrigin: "24% 50%", transform: `rotate(${armAngle}deg)` }}
        >
          <div className="absolute rounded-full bg-gradient-to-b from-zinc-500 to-zinc-700 shadow" style={{ width: "17%", aspectRatio: "1", top: "12%", left: "1%" }} />
          <div className="absolute top-[34%] h-[32%] w-[72%] rounded-full bg-gradient-to-b from-zinc-200 via-zinc-400 to-zinc-300 shadow-md" style={{ left: "26%" }} />
          <div className="absolute rounded-[2px] bg-zinc-300 shadow-lg" style={{ width: "9%", height: "150%", top: "8%", left: "92%", transform: "rotate(8deg)" }} />
        </div>
        <div className="absolute rounded-full bg-gradient-to-br from-zinc-200 to-zinc-500 shadow-lg ring-1 ring-black/40" style={{ width: "10%", aspectRatio: "1", left: "73%", top: "5%" }} />
      </div>
      <span className="sr-only">{title}</span>
    </div>
  );
}

function StyleProgressBar({ positionMs, durationMs, onSeekRatio, dark }: { positionMs: number; durationMs: number; onSeekRatio?: (ratio: number) => void; dark: boolean }) {
  if (!durationMs || durationMs <= 0) return null;
  const pct = Math.min(100, Math.max(0, (positionMs / durationMs) * 100));
  const seek = onSeekRatio;
  return (
    <div className="w-full">
      <div
        role={seek ? "slider" : undefined}
        tabIndex={seek ? 0 : undefined}
        aria-label={seek ? "Playback position" : undefined}
        aria-valuemin={0}
        aria-valuemax={durationMs}
        aria-valuenow={Math.round(positionMs)}
        onClick={seek ? (e) => { const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; seek(Math.min(1, Math.max(0, x))); } : undefined}
        className={cn("h-1.5 rounded-full", dark ? "bg-white/25" : "bg-[var(--input)]", seek && "cursor-pointer")}
      >
        <div className={cn("h-full rounded-full transition-[width] duration-500 ease-linear", dark ? "bg-white/90" : "bg-accent")} style={{ width: `${pct}%` }} />
      </div>
      <div className={cn("mt-1.5 flex justify-between text-[11px] tabular-nums", dark ? "text-white/60" : "text-faint")}>
        <span>{fmt(positionMs)}</span>
        <span>-{fmt(durationMs - positionMs)}</span>
      </div>
    </div>
  );
}

export type MusicPlayerSurfaceProps = {
  style: MusicPlayerStyle;
  /** Dynamically detected provider display name (Spotify / Music Detection / YouTube Music / Audius). */
  provider: string;
  title: string;
  artists?: string | null;
  album?: string | null;
  artwork?: string | null;
  playing: boolean;
  positionMs?: number;
  durationMs?: number;
  /** Existing playback-control buttons; rendered unchanged inside the styled control panel. */
  controls?: ReactNode;
  /** Optional notice rendered below the controls (e.g. premium requirement). */
  footer?: ReactNode;
  /** Optional seek handler receiving an LTR ratio in [0,1]; omit for display-only progress. */
  onSeekRatio?: (ratio: number) => void;
  compact?: boolean;
  href?: string;
  hrefLabel?: string;
};

/** Presentational now-playing surface for the non-classic glass styles. */
export function MusicPlayerSurface({ style, provider, title, artists, album, artwork, playing, positionMs = 0, durationMs = 0, controls, footer, onSeekRatio, compact = false, href, hrefLabel }: MusicPlayerSurfaceProps) {
  const { t } = useApp();
  const art = artwork ?? null;
  const status = playing ? t("Now playing") : t("Paused");
  const progress = <StyleProgressBar positionMs={positionMs} durationMs={durationMs} onSeekRatio={onSeekRatio} dark={style === "album" || style === "vinyl"} />;
  const openLink = href ? <a href={href} className={cn("glass-btn btn-icon shrink-0", compact ? "size-9" : "")} aria-label={hrefLabel ?? t("Open Music")}><Music2 className="size-4" /></a> : null;

  if (style === "album") {
    if (compact) {
      return (
        <Card>
          <div className="now-playing-widget relative overflow-hidden">
            <div className="absolute inset-0" aria-hidden>
              {art ? <img src={art} alt="" className="size-full scale-105 object-cover" /> : <div className="size-full bg-[linear-gradient(135deg,var(--g1),var(--g2))]" />}
              <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,.88),rgba(0,0,0,.55)_55%,rgba(0,0,0,.35))]" />
            </div>
            <div className="relative flex items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <MusicProviderBadge provider={provider} playing={playing} dark />
                </div>
                <p className="now-playing-title mt-1.5 truncate text-base font-semibold text-white">{title}</p>
                <p className="now-playing-artist truncate text-sm text-white/70">{artists}{album ? ` · ${album}` : ""}</p>
                {durationMs > 0 && <div className="mt-1.5">{progress}</div>}
              </div>
              {openLink}
            </div>
          </div>
        </Card>
      );
    }
    return (
      <Card className="relative overflow-hidden rounded-[var(--radius-lg)] shadow-[0_30px_90px_rgba(0,0,0,.45)]">
        <div className="absolute inset-0" aria-hidden>
          {art ? <img src={art} alt="" className="size-full scale-105 object-cover" /> : <div className="size-full bg-[linear-gradient(135deg,var(--g1),var(--g2))]" />}
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,.9),rgba(0,0,0,.55)_50%,rgba(0,0,0,.3))]" />
        </div>
        <div className="relative flex min-h-[380px] flex-col justify-between gap-6 p-5 sm:min-h-[440px] sm:p-8">
          <div className="flex items-start justify-between gap-3">
            <MusicProviderBadge provider={provider} playing={playing} dark />
            {openLink}
          </div>
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-white/70"><span aria-hidden className={cn("size-2 rounded-full", playing ? "animate-pulse bg-emerald-400" : "bg-amber-400")} />{status}</p>
            <h2 className="mt-2 line-clamp-2 text-3xl font-semibold leading-tight tracking-tight text-white drop-shadow-lg sm:text-5xl">{title}</h2>
            {artists && <p className="mt-3 truncate text-lg text-white/80">{artists}</p>}
            {album && <p className="truncate text-sm text-white/55">{album}</p>}
            <div className="mt-5">{progress}</div>
            {(controls || footer) && (
              <div className="mt-5 rounded-[calc(var(--radius)*.8)] border border-white/15 bg-white/10 p-3 backdrop-blur-xl">
                {controls}
                {footer && <div className="mt-1">{footer}</div>}
              </div>
            )}
          </div>
        </div>
      </Card>
    );
  }

  if (style === "vinyl") {
    if (compact) {
      return (
        <Card>
          <style dangerouslySetInnerHTML={{ __html: PLAYER_CSS }} />
          <div className="now-playing-widget relative overflow-hidden">
            <div className="flex items-center gap-3 p-4">
              <div className="size-16 shrink-0"><VinylDisc artwork={art} playing={playing} title={title} /></div>
              <div className="min-w-0 flex-1">
                <MusicProviderBadge provider={provider} playing={playing} />
                <p className="now-playing-title mt-1.5 truncate text-base font-semibold">{title}</p>
                <p className="now-playing-artist truncate text-sm text-muted">{artists}{album ? ` · ${album}` : ""}</p>
                {durationMs > 0 && <div className="mt-1.5">{progress}</div>}
              </div>
              {openLink}
            </div>
          </div>
        </Card>
      );
    }
    return (
      <Card className="overflow-hidden rounded-[var(--radius-lg)]">
        <style dangerouslySetInnerHTML={{ __html: PLAYER_CSS }} />
        <div className="grid items-center gap-8 p-5 sm:p-8 md:grid-cols-[minmax(0,44%)_1fr]">
          <div className="mx-auto w-full max-w-[420px]">
            <VinylDisc artwork={art} playing={playing} title={title} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <MusicProviderBadge provider={provider} playing={playing} />
              <p className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted"><span aria-hidden className={cn("size-2 rounded-full", playing ? "animate-pulse bg-emerald-400" : "bg-amber-400")} />{status}</p>
            </div>
            <h2 className="mt-3 line-clamp-2 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h2>
            {artists && <p className="mt-3 truncate text-lg text-muted">{artists}</p>}
            {album && <p className="truncate text-sm text-faint">{album}</p>}
            <div className="mt-6">{progress}</div>
            {(controls || footer) && (
              <div className="mt-5 rounded-[calc(var(--radius)*.8)] border border-line bg-[var(--card)] p-3 backdrop-blur-xl">
                {controls}
                {footer && <div className="mt-1">{footer}</div>}
              </div>
            )}
          </div>
        </div>
      </Card>
    );
  }

  // style === "aurora": frosted glass card, artwork left, artwork-tinted glow.
  const auroraStyle: CSSProperties | undefined = art ? { backgroundImage: `url("${art}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined;
  if (compact) {
    return (
      <Card className="relative overflow-hidden">
        <style dangerouslySetInnerHTML={{ __html: PLAYER_CSS }} />
        {auroraStyle && <div aria-hidden className="mpl-aurora absolute -left-10 -top-12 size-44 rounded-full opacity-45" style={auroraStyle} />}
        <div className="now-playing-widget relative flex items-center gap-3 p-4">
          <div className="size-16 shrink-0 overflow-hidden rounded-2xl border border-line bg-card shadow-lg">{art ? <img src={art} alt="" className="size-full object-cover" /> : ART_FALLBACK}</div>
          <div className="min-w-0 flex-1">
            <MusicProviderBadge provider={provider} playing={playing} />
            <p className="now-playing-title mt-1.5 truncate text-base font-semibold">{title}</p>
            <p className="now-playing-artist truncate text-sm text-muted">{artists}{album ? ` · ${album}` : ""}</p>
            {durationMs > 0 && <div className="mt-1.5">{progress}</div>}
          </div>
          {openLink}
        </div>
      </Card>
    );
  }
  return (
    <Card className="relative overflow-hidden rounded-[var(--radius-lg)] shadow-2xl">
      <style dangerouslySetInnerHTML={{ __html: PLAYER_CSS }} />
      {auroraStyle && <>
        <div aria-hidden className="mpl-aurora absolute -left-16 -top-24 size-80 rounded-full opacity-45" style={auroraStyle} />
        <div aria-hidden className="mpl-aurora absolute -bottom-24 -right-14 size-72 rounded-full opacity-35" style={auroraStyle} />
      </>}
      <div className="relative grid items-center gap-6 p-5 sm:grid-cols-[minmax(0,240px)_1fr] sm:gap-8 sm:p-8">
        <div className="mx-auto aspect-square w-full max-w-[240px] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-card shadow-2xl">
          {art ? <img src={art} alt="" className="size-full object-cover" /> : ART_FALLBACK}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <MusicProviderBadge provider={provider} playing={playing} />
            {openLink}
          </div>
          <h2 className="mt-3 line-clamp-2 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h2>
          {artists && <p className="mt-2.5 truncate text-lg text-muted">{artists}</p>}
          {album && <p className="truncate text-sm text-faint">{album}</p>}
          <div className="mt-5">{progress}</div>
          {(controls || footer) && (
            <div className="mt-5 rounded-[calc(var(--radius)*.8)] border border-line bg-[var(--card)] p-3 backdrop-blur-xl">
              {controls}
              {footer && <div className="mt-1">{footer}</div>}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
