"use client";

import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { cn } from "@/components/ui";
import { WALLPAPERS } from "@/lib/focus";
import { FOCUS_STATIC_WALLPAPERS, removeUploadedWallpaper, saveWallpaperSelection, storeUploadedWallpaper, type FocusWallpaperSelection } from "@/lib/focus-wallpapers";

export function FocusWallpaperPicker({ selectedId, uploaded, onSelect, onUpload, onRemove, t }: {
  selectedId: FocusWallpaperSelection;
  uploaded: boolean;
  onSelect: (id: FocusWallpaperSelection, url: string | null) => void;
  onUpload: (url: string) => void;
  onRemove: () => void;
  t: (value: string) => string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function chooseFile(file?: File) {
    if (!file || busy) return;
    setBusy(true);
    setMessage(t("Saving image on this device…"));
    try {
      const url = await storeUploadedWallpaper(file);
      onUpload(url);
      setMessage(t("Image saved locally on this device. It will remain available after refresh."));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("Could not save this image."));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function clearUpload() {
    setBusy(true);
    try {
      await removeUploadedWallpaper();
      onRemove();
      setMessage(t("Uploaded image removed from this device."));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("Could not remove this image."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <section aria-labelledby="static-wallpapers-heading">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div><h3 id="static-wallpapers-heading" className="text-xs font-semibold text-white/80">{t("Static Wallpapers")}</h3><p className="mt-1 text-[10px] text-white/45">{t("Choose a still image for your Focus Zone")}</p></div>
          <span className="text-[10px] text-white/40">{t("8 wallpapers")}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-2">
          {FOCUS_STATIC_WALLPAPERS.map((wallpaper) => (
            <button key={wallpaper.id} type="button" onClick={() => { try { saveWallpaperSelection(wallpaper.id); } catch (error) { setMessage(error instanceof Error ? error.message : t("Could not remember this selection.")); } onSelect(wallpaper.id, `/images/wallpapers/${wallpaper.file}`); }} aria-pressed={selectedId === wallpaper.id}
              className={cn("overflow-hidden rounded-xl border text-start transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80", selectedId === wallpaper.id ? "border-white/80 ring-1 ring-white/35" : "border-white/10 hover:border-white/35")}>
              <div className="aspect-video overflow-hidden bg-white/5"><img src={`/images/wallpapers/${wallpaper.file}`} alt="" loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-500 hover:scale-105" /></div>
              <span className="flex items-center justify-between gap-2 px-2 py-2 text-[11px] font-medium text-white/85"><span>{t(wallpaper.label)}</span>{selectedId === wallpaper.id && <span aria-label={t("Selected")} className="size-1.5 shrink-0 rounded-full bg-white" />}</span>
            </button>
          ))}
          <button type="button" onClick={() => { try { saveWallpaperSelection("none"); } catch (error) { setMessage(error instanceof Error ? error.message : t("Could not remember this selection.")); } onSelect("none", null); }} aria-pressed={selectedId === "none"}
            className={cn("flex min-h-20 items-center justify-center rounded-xl border border-dashed text-xs text-white/65", selectedId === "none" ? "border-white/70 bg-white/10" : "border-white/15 bg-white/[.03] hover:bg-white/[.07]")}>{t("No wallpaper")}</button>
        </div>
      </section>
      <section aria-labelledby="animated-wallpapers-heading" className="border-t border-white/10 pt-4">
        <div className="mb-2"><h3 id="animated-wallpapers-heading" className="text-xs font-semibold text-white/80">{t("Animated Scenes")}</h3><p className="mt-1 text-[10px] leading-relaxed text-white/45">{t("Lightweight animated SVG scenes. MP4 video backgrounds are not installed yet.")}</p></div>
        <div className="grid grid-cols-2 gap-2">
          {WALLPAPERS.map((wallpaper) => (
            <button key={wallpaper.id} type="button" onClick={() => { try { saveWallpaperSelection(wallpaper.id); } catch (error) { setMessage(error instanceof Error ? error.message : t("Could not remember this selection.")); } onSelect(wallpaper.id, null); }} aria-pressed={selectedId === wallpaper.id}
              className={cn("overflow-hidden rounded-xl border text-start transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80", selectedId === wallpaper.id ? "border-white/80 ring-1 ring-white/35" : "border-white/10 hover:border-white/35")}>
              <div className="aspect-video overflow-hidden bg-white/5"><img src={"/focus-wallpapers/" + wallpaper.id + ".svg"} alt="" loading="lazy" decoding="async" className="size-full object-cover" /></div>
              <span className="block px-2 py-2 text-[11px] font-medium text-white/85">{t(wallpaper.label)}</span>
              <span className="block px-2 pb-2 text-[10px] leading-snug text-white/45">{t(wallpaper.hint)}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="border-t border-white/10 pt-3">
        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 text-xs text-white hover:bg-white/15 disabled:cursor-wait disabled:opacity-60"><ImagePlus className="size-4" />{busy ? t("Saving…") : t("Upload background image")}</button>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={busy} onChange={(event) => void chooseFile(event.currentTarget.files?.[0])} />
        {uploaded && <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-2"><span className="text-[10px] text-white/60">{t("Your local upload is saved on this device")}</span><button type="button" disabled={busy} onClick={() => void clearUpload()} className="flex items-center gap-1 text-[10px] text-white/55 hover:text-white disabled:opacity-50"><Trash2 className="size-3" />{t("Remove")}</button></div>}
        {message && <p role="status" aria-live="polite" className="mt-2 text-[10px] leading-relaxed text-white/60">{message}</p>}
      </section>
    </div>
  );
}
