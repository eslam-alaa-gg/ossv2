"use client";
import { Check } from "lucide-react";
import { useApp } from "@/components/providers";
import { Card, cn, useUI } from "@/components/ui";
import type { PlayerStyle } from "@/lib/prefs";
import { FullAlbumPlayer } from "./full-album-player";
import { ReferencePlayer } from "./reference-player";
import { VinylPlayer } from "./vinyl-player";
import type { PlayerStyleId, StyledPlayerPayload } from "./shared";

export type { MusicProviderId, PlayerStyleId, StyledPlayerPayload } from "./shared";
export { FullAlbumPlayer } from "./full-album-player";
export { VinylPlayer } from "./vinyl-player";
export { ReferencePlayer } from "./reference-player";

export const PLAYER_STYLES: { id: PlayerStyleId; label: string; labelAr: string; hint: string; hintAr: string }[] = [
  { id: "album", label: "Full Album Art", labelAr: "غلاف الألبوم الكامل", hint: "Artwork as the whole backdrop", hintAr: "الغلاف كخلفية كاملة للمشغل" },
  { id: "vinyl", label: "Vinyl Record", labelAr: "أسطوانة الفينيل", hint: "Spinning record with a tonearm", hintAr: "أسطوانة دوّارة مع ذراع القراءة" },
  { id: "reference", label: "Reference-Inspired", labelAr: "الطراز المرجعي", hint: "Minimal now-playing card", hintAr: "بطاقة تشغيل بسيطة" },
];

const STYLE_LABELS: Record<PlayerStyleId, string> = { album: "Full Album Art", vinyl: "Vinyl Record", reference: "Reference-Inspired" };
const STYLE_LABELS_AR: Record<PlayerStyleId, string> = { album: "غلاف الألبوم الكامل", vinyl: "أسطوانة الفينيل", reference: "الطراز المرجعي" };
export const playerStyleLabel = (id: PlayerStyle, ar: boolean) => (ar ? STYLE_LABELS_AR[id as PlayerStyleId] : STYLE_LABELS[id as PlayerStyleId]);

/**
 * Renders the selected player style for the given provider payload.
 * Pure presentation dispatcher: playback state lives entirely in the caller,
 * so switching styles never resets or interrupts playback.
 */
export function StyledMusicPlayer(props: StyledPlayerPayload) {
  const { prefs } = useApp();
  const style: PlayerStyleId = (prefs.music.playerStyle as PlayerStyleId) || "album";
  if (style === "vinyl") return <VinylPlayer {...props} />;
  if (style === "reference") return <ReferencePlayer {...props} />;
  return <FullAlbumPlayer {...props} />;
}

/** The Music-section selector for the three player styles. */
export function PlayerStylePicker({ className }: { className?: string }) {
  const { prefs, savePrefs, t, lang } = useApp();
  const { run } = useUI();
  const ar = lang === "ar";
  const current: PlayerStyleId = (prefs.music.playerStyle as PlayerStyleId) || "album";
  const choose = (id: PlayerStyleId) => {
    if (id === current) return;
    void run(() => savePrefs({ music: { playerStyle: id } }));
  };
  return (
    <Card className={cn("mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3", className)}>
      <div className="min-w-0">
        <p className="text-sm font-medium">{t("Player style")}</p>
        <p className="mt-0.5 text-xs text-muted">{ar ? "اختر مظهر مشغل الموسيقى — التبديل لا يوقف التشغيل الحالي." : "Choose how the music player looks — switching never interrupts playback."}</p>
      </div>
      <div role="radiogroup" aria-label={t("Music player style")} className="flex flex-wrap gap-2">
        {PLAYER_STYLES.map((s) => {
          const selected = current === s.id;
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={selected}
              title={ar ? s.hintAr : s.hint}
              onClick={() => choose(s.id)}
              className={cn("glass-btn btn-sm", selected && "ring-1 ring-accent")}
            >
              <span className={cn("mpl-preview", `mpl-preview-${s.id}`)} aria-hidden="true" />
              {ar ? s.labelAr : s.label}
              {selected && <Check className="size-3.5 text-accent" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
