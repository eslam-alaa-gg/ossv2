"use client";
/* eslint-disable @next/next/no-img-element */
import { AudioLines, CirclePlay, Disc3, Music2, Radar, Waves } from "lucide-react";
import { useApp } from "@/components/providers";
import { cn } from "@/components/ui";

/**
 * Shared presentation-layer contracts for the selectable music player styles.
 * This module is presentation only: playback engines, provider integrations and
 * state management stay untouched and feed data in through `StyledPlayerPayload`.
 */

export type MusicProviderId = "spotify" | "youtube" | "audius" | "detection";
export type PlayerStyleId = "album" | "vinyl" | "reference";

export const PLAYER_STYLE_IDS: readonly PlayerStyleId[] = ["album", "vinyl", "reference"] as const;

/** Uniform data + callbacks contract every provider feeds into the styled players. */
export type StyledPlayerPayload = {
  /** Active provider, detected dynamically by the calling integration. */
  provider: MusicProviderId;
  title: string | null;
  artist: string | null;
  album?: string | null;
  artwork?: string | null;
  playing?: boolean;
  hasTrack?: boolean;
  positionMs?: number;
  durationMs?: number;
  /** When false (e.g. Spotify without Premium) transport controls render disabled. */
  canControl?: boolean;
  busy?: boolean;
  deviceName?: string | null;
  /** Shuffle is a read-only state indicator; toggling stays with the provider. */
  shuffle?: boolean | null;
  /** Secondary status text (idle hints, queue info, …). */
  statusHint?: string | null;
  onToggle?: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  /** Position in milliseconds. */
  onSeek?: (positionMs: number) => void;
  /** Deep link to the track on the provider's own service. */
  externalHref?: string | null;
  /** Optional extra action (video toggle, queue, …) placed in the style's native slot. */
  trailing?: React.ReactNode;
  className?: string;
};

export const PROVIDER_META: Record<MusicProviderId, { name: string; Icon: typeof Music2 }> = {
  spotify: { name: "Spotify", Icon: AudioLines },
  youtube: { name: "YouTube Music", Icon: CirclePlay },
  audius: { name: "Audius", Icon: Waves },
  detection: { name: "Music Detection", Icon: Radar },
};

export function formatSeconds(value: number): string {
  const s = Math.max(0, Math.floor(value || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Shared translated strings for the player styles. */
export function usePlayerStrings() {
  const { t, lang } = useApp();
  const ar = lang === "ar";
  return {
    t,
    lang,
    ar,
    providerMeta: (id: MusicProviderId) => PROVIDER_META[id],
    nothingPlaying: t("Nothing playing"),
    nowPlaying: t("Now playing"),
    paused: t("Paused"),
    play: t("Play"),
    pause: t("Pause"),
    previousTrack: t("Previous track"),
    nextTrack: t("Next track"),
    playbackPosition: t("Playback position"),
    openOnProvider: (name: string) => (ar ? `افتح في ${name}` : `Open in ${name}`),
    idleHint: (providerName: string) =>
      ar ? `شغّل مقطعًا من ${providerName} وسيظهر هنا تلقائيًا.` : `Start playing something in ${providerName} — it will appear here.`,
    mutedLabel: ar ? "صامت" : "Muted",
  };
}

/** Provider identity chip (icon in a glass circle + provider name). */
export function ProviderIdentity({ provider, className, iconClassName }: { provider: MusicProviderId; className?: string; iconClassName?: string }) {
  const { providerMeta } = usePlayerStrings();
  const { name, Icon } = providerMeta(provider);
  return (
    <span className={cn("mpl-provider", className)}>
      <span className={cn("mpl-provider-i", iconClassName)} aria-hidden>
        <Icon className="size-4" />
      </span>
      <span className="mpl-provider-name">{name}</span>
    </span>
  );
}

/** Artwork with a graceful fallback for providers that ship no artwork. */
export function Artwork({ src, alt, className, fallbackClassName, iconClassName }: { src?: string | null; alt: string; className?: string; fallbackClassName?: string; iconClassName?: string }) {
  if (src) return <img src={src} alt={alt} className={cn("size-full object-cover", className)} loading="lazy" />;
  return (
    <span className={cn("grid size-full place-items-center", fallbackClassName)} aria-hidden>
      <Disc3 className={cn("size-1/3 text-current opacity-50", iconClassName)} />
    </span>
  );
}

/**
 * Click/keyboard seek helper shared by the styles. Converts a pointer position
 * into track milliseconds, honouring RTL documents (progress mirrored).
 */
export function seekPositionMs(el: HTMLElement, clientX: number, durationMs: number): number {
  if (!(durationMs > 0)) return 0;
  const rect = el.getBoundingClientRect();
  let x = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
  if (typeof document !== "undefined" && document.dir === "rtl") x = 1 - x;
  return Math.max(0, Math.min(1, x)) * durationMs;
}

export const clamp01 = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
