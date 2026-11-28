/* eslint-disable @next/next/no-img-element */
import type { WallpaperScene } from "@/lib/focus";

export function FocusWallpaperLayer({ scene, failed, reducedMotion = false, onError }: { scene: WallpaperScene; failed: boolean; reducedMotion?: boolean; onError: () => void }) {
  return (
    <div className={`focus-wallpaper focus-wallpaper-${scene}`} aria-hidden>
      {!failed && !reducedMotion ? <img src={`/focus-wallpapers/${scene}.svg`} alt="" decoding="async" fetchPriority="high" onError={onError} className="size-full object-cover" /> : <span className="focus-wallpaper-static" />}
      <div className="absolute inset-0 bg-black/20" />
    </div>
  );
}
