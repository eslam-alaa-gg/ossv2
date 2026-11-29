"use client";

import { useEffect, useRef, useState } from "react";
import { Film, ImagePlus, Trash2 } from "lucide-react";
import { cn } from "@/components/ui";
import { FOCUS_STATIC_WALLPAPERS, removeUploadedWallpaper, saveWallpaperSelection, storeUploadedWallpaper, storeUploadedVideo, type FocusWallpaperSelection } from "@/lib/focus-wallpapers";

type CommunityWallpaper = { file: string; url: string; type: "video" | "svg" };

export function FocusWallpaperPicker({ selectedId, uploaded, uploadedVideo, onSelect, onUpload, onUploadVideo, onRemove, t }: {
  selectedId: FocusWallpaperSelection;
  uploaded: boolean;
  uploadedVideo: boolean;
  onSelect: (id: FocusWallpaperSelection, url: string | null) => void;
  onUpload: (url: string) => void;
  onUploadVideo: (url: string) => void;
  onRemove: (kind: "image" | "video") => void;
  t: (value: string) => string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [communityWallpapers, setCommunityWallpapers] = useState<CommunityWallpaper[]>([]);
  const [communityLoading, setCommunityLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch("/api/focus-wallpapers", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error("Could not load shared wallpapers.");
      return response.json() as Promise<{ wallpapers?: CommunityWallpaper[] }>;
    }).then((data) => { if (active) setCommunityWallpapers(Array.isArray(data.wallpapers) ? data.wallpapers : []); })
      .catch(() => { if (active) setCommunityWallpapers([]); })
      .finally(() => { if (active) setCommunityLoading(false); });
    return () => { active = false; };
  }, []);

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

  async function chooseVideo(file?: File) {
    if (!file || busy) return;
    setBusy(true);
    setMessage(t("Saving MP4 video on this device…"));
    try {
      const url = await storeUploadedVideo(file);
      onUploadVideo(url);
      setMessage(t("MP4 video saved locally on this device."));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("Could not save this video."));
    } finally {
      setBusy(false);
      if (videoInputRef.current) videoInputRef.current.value = "";
    }
  }

  async function clearUpload(kind: "image" | "video") {
    setBusy(true);
    try {
      await removeUploadedWallpaper(kind);
      onRemove(kind);
      setMessage(kind === "video" ? t("Uploaded video removed from this device.") : t("Uploaded image removed from this device."));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("Could not remove this background."));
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
      <section aria-labelledby="community-wallpapers-heading" className="border-t border-white/10 pt-4">
        <div className="mb-3"><h3 id="community-wallpapers-heading" className="text-xs font-semibold text-white/80">{t("Community wallpapers")}</h3><p className="mt-1 text-[10px] leading-relaxed text-white/45">{t("Shared MP4 and SVG backgrounds available to everyone.")}</p></div>
        {communityLoading ? <p className="rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-[10px] text-white/40">{t("Loading shared wallpapers…")}</p> : communityWallpapers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 px-3 py-6 text-center"><p className="text-xs text-white/55">{t("No shared wallpapers yet.")}</p><p className="mt-1 text-[10px] leading-relaxed text-white/35">{t("Add MP4 or SVG files to public/focus-wallpapers on GitHub.")}</p></div>
        ) : <div className="grid grid-cols-2 gap-2">
          {communityWallpapers.map((wallpaper) => {
            const selection = `community:${wallpaper.file}`;
            const selected = selectedId === selection;
            return <button key={wallpaper.file} type="button" onClick={() => { try { saveWallpaperSelection(selection); } catch (error) { setMessage(error instanceof Error ? error.message : t("Could not remember this selection.")); return; } onSelect(selection, wallpaper.url); }} aria-pressed={selected}
              className={cn("overflow-hidden rounded-xl border text-start transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80", selected ? "border-white/80 ring-1 ring-white/35" : "border-white/10 hover:border-white/35")}>
              <div className="relative aspect-video overflow-hidden bg-white/5">
                {wallpaper.type === "video" ? <video src={wallpaper.url} muted loop autoPlay playsInline preload="metadata" aria-hidden className="size-full object-cover" /> : <img src={wallpaper.url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />}
                <span className="absolute bottom-1.5 end-1.5 rounded-md bg-black/65 px-1.5 py-1 text-[9px] uppercase text-white/80">{wallpaper.type === "video" ? "MP4" : "SVG"}</span>
              </div>
              <span className="flex items-center justify-between gap-2 px-2 py-2 text-[10px] font-medium text-white/80"><span className="min-w-0 truncate">{wallpaper.file.replace(/\.(mp4|svg)$/i, "")}</span>{selected && <span aria-label={t("Selected")} className="size-1.5 shrink-0 rounded-full bg-white" />}</span>
            </button>;
          })}
        </div>}
      </section>
      <section className="border-t border-white/10 pt-3 space-y-2">
        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 text-xs text-white hover:bg-white/15 disabled:cursor-wait disabled:opacity-60"><ImagePlus className="size-4" />{busy ? t("Saving…") : t("Upload background image")}</button>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={busy} onChange={(event) => void chooseFile(event.currentTarget.files?.[0])} />
        <button type="button" disabled={busy} onClick={() => videoInputRef.current?.click()} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 text-xs text-white hover:bg-white/15 disabled:cursor-wait disabled:opacity-60"><Film className="size-4" />{busy ? t("Saving…") : t("Upload MP4 video")}</button>
        <input ref={videoInputRef} type="file" accept="video/mp4,.mp4" className="sr-only" disabled={busy} onChange={(event) => void chooseVideo(event.currentTarget.files?.[0])} />
        {uploaded && <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-2"><span className="text-[10px] text-white/60">{t("Your local image is saved on this device")}</span><button type="button" disabled={busy} onClick={() => void clearUpload("image")} className="flex items-center gap-1 text-[10px] text-white/55 hover:text-white disabled:opacity-50"><Trash2 className="size-3" />{t("Remove")}</button></div>}
        {uploadedVideo && <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-2"><span className="text-[10px] text-white/60">{t("Your MP4 video is saved on this device")}</span><button type="button" disabled={busy} onClick={() => void clearUpload("video")} className="flex items-center gap-1 text-[10px] text-white/55 hover:text-white disabled:opacity-50"><Trash2 className="size-3" />{t("Remove")}</button></div>}
        <p className="text-[10px] leading-relaxed text-white/40">{t("MP4 only · Up to 100 MB · Stored locally in this browser")}</p>
        {message && <p role="status" aria-live="polite" className="text-[10px] leading-relaxed text-white/60">{message}</p>}
      </section>
    </div>
  );
}
