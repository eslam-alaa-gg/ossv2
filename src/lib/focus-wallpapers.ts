export const FOCUS_STATIC_WALLPAPERS = [
  { id: "crimson-aurora", label: "Crimson Aurora", file: "picgini-snowy-lighthouse-on-a-cliff-under-red-aurora-sky-with-northe-2560x1440.jpg" },
  { id: "midnight-cat", label: "Midnight Cat", file: "lullpane-window-cat-desktop.jpg" },
  { id: "red-rain", label: "Red Rain", file: "picgini-empty-public-tram-interior-looking-through-at-rainy-city-str-2560x1440.jpg" },
  { id: "dream-valley", label: "Dream Valley", file: "picgini-hot-air-balloons-gliding-over-a-misty-river-valley-at-dawn-w-2560x1440.jpg" },
  { id: "neon-city", label: "Neon City", file: "picgini-dark-narrow-alleyway-at-night-illuminated-by-bright-red-neon.jpg" },
  { id: "winter-village", label: "Winter Village", file: "lullpane-blizzard-desktop.jpg" },
  { id: "autumn-leaves", label: "Autumn Leaves", file: "lullpane-falling-leaves-desktop.jpg" },
  { id: "silent-forest", label: "Silent Forest", file: "lullpane-snowfall-pine-forest-desktop.jpg" },
] as const;

export type StaticWallpaperId = (typeof FOCUS_STATIC_WALLPAPERS)[number]["id"];
export type FocusWallpaperSelection = StaticWallpaperId | `community:${string}` | "uploaded" | "uploaded-video" | "none" | null;

const DB_NAME = "oss-focus-wallpapers";
const STORE_NAME = "uploads";
const SELECTION_KEY = "oss.focus.wallpaper";
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const MAX_VIDEO_UPLOAD_BYTES = 100 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

function openWallpaperDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Local image storage is not available in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local image storage."));
    request.onblocked = () => reject(new Error("Local image storage is busy. Close other OSS tabs and try again."));
  });
}

export function getSavedWallpaperSelection(): FocusWallpaperSelection {
  if (typeof window === "undefined") return null;
  let value: string | null = null;
  try { value = window.localStorage.getItem(SELECTION_KEY); } catch { return null; }
  if (value === "uploaded" || value === "uploaded-video" || value === "none") return value;
  if (FOCUS_STATIC_WALLPAPERS.some((wallpaper) => wallpaper.id === value)) return value as StaticWallpaperId;
  if (["aurora", "forest", "ocean", "rain", "sunset", "cosmos"].includes(value ?? "")) {
    try { window.localStorage.setItem(SELECTION_KEY, "none"); } catch { /* retain a safe in-memory fallback */ }
    return "none";
  }
  if (typeof value === "string" && value.startsWith("community:")) {
    const file = value.slice("community:".length);
    return /^[A-Za-z0-9][A-Za-z0-9._-]*\.(mp4|svg)$/i.test(file) && !file.includes("..") ? value as `community:${string}` : null;
  }
  return null;
}

export function saveWallpaperSelection(value: FocusWallpaperSelection): void {
  if (typeof window === "undefined") return;
  try {
    if (value) window.localStorage.setItem(SELECTION_KEY, value);
    else window.localStorage.removeItem(SELECTION_KEY);
  } catch {
    throw new Error("Browser storage is blocked. Allow site storage to remember your wallpaper selection.");
  }
}

export async function loadSavedWallpaper(value: FocusWallpaperSelection): Promise<string | null> {
  if (!value || value === "none") return null;
  if (value.startsWith("community:")) {
    const file = value.slice("community:".length);
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.(mp4|svg)$/i.test(file) || file.includes("..")) return null;
    return `/focus-wallpapers/${encodeURIComponent(file)}`;
  }
  if (value !== "uploaded" && value !== "uploaded-video") {
    const wallpaper = FOCUS_STATIC_WALLPAPERS.find((item) => item.id === value);
    return wallpaper ? `/images/wallpapers/${wallpaper.file}` : null;
  }
  const db = await openWallpaperDb();
  try {
    const key = value === "uploaded" ? "uploaded" : "uploaded-video";
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(key);
      request.onsuccess = () => resolve((request.result?.blob as Blob | undefined) ?? null);
      request.onerror = () => reject(request.error ?? new Error("Could not restore your uploaded wallpaper."));
    });
    return blob ? URL.createObjectURL(blob) : null;
  } finally {
    db.close();
  }
}

export async function storeUploadedWallpaper(file: File): Promise<string> {
  if (!ACCEPTED_TYPES.has(file.type)) throw new Error("Choose a JPG, PNG, WebP or AVIF image.");
  if (!file.size || file.size > MAX_UPLOAD_BYTES) throw new Error("Choose an image smaller than 12 MB.");
  const previewUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = previewUrl;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error("This image could not be opened.");
  } catch {
    URL.revokeObjectURL(previewUrl);
    throw new Error("This image file is invalid or unsupported.");
  }
  const db = await openWallpaperDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put({ id: "uploaded", blob: file.slice(0, file.size, file.type), name: file.name, mime: file.type, updatedAt: Date.now() });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Could not save the image on this device."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Image storage was interrupted."));
    });
  } catch (error) {
    URL.revokeObjectURL(previewUrl);
    if (error instanceof DOMException && error.name === "QuotaExceededError") throw new Error("This device is out of storage space. Remove an old local file and try again.");
    throw error;
  } finally {
    db.close();
  }
  try {
    saveWallpaperSelection("uploaded");
  } catch (error) {
    const rollbackDb = await openWallpaperDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = rollbackDb.transaction(STORE_NAME, "readwrite");
        transaction.objectStore(STORE_NAME).delete("uploaded");
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    } finally { rollbackDb.close(); }
    URL.revokeObjectURL(previewUrl);
    throw error;
  }
  return previewUrl;
}


export async function storeUploadedVideo(file: File): Promise<string> {
  const hasMp4Extension = /\.mp4$/i.test(file.name);
  if (file.type !== "video/mp4" && !(file.type === "" && hasMp4Extension)) {
    throw new Error("Choose an MP4 video file.");
  }
  if (!file.size || file.size > MAX_VIDEO_UPLOAD_BYTES) {
    throw new Error("Choose an MP4 video smaller than 100 MB.");
  }

  const previewUrl = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.src = previewUrl;
    await new Promise<void>((resolve, reject) => {
      let timeout = 0;
      const cleanup = () => {
        window.clearTimeout(timeout);
        video.removeEventListener("loadedmetadata", onLoaded);
        video.removeEventListener("error", onError);
      };
      timeout = window.setTimeout(() => {
        cleanup();
        reject(new Error("Video validation timed out."));
      }, 15000);
      const onLoaded = () => {
        cleanup();
        if (video.videoWidth > 0 && video.videoHeight > 0 && Number.isFinite(video.duration) && video.duration > 0) resolve();
        else reject(new Error("This MP4 video could not be decoded."));
      };
      const onError = () => { cleanup(); reject(new Error("This MP4 video is invalid or unsupported.")); };
      video.addEventListener("loadedmetadata", onLoaded, { once: true });
      video.addEventListener("error", onError, { once: true });
      video.load();
    });
  } catch {
    URL.revokeObjectURL(previewUrl);
    throw new Error("This MP4 video is invalid or unsupported by this browser.");
  }

  let db: IDBDatabase;
  try {
    db = await openWallpaperDb();
  } catch (error) {
    URL.revokeObjectURL(previewUrl);
    throw error;
  }
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put({ id: "uploaded-video", blob: file.slice(0, file.size, "video/mp4"), name: file.name, mime: "video/mp4", updatedAt: Date.now() });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Could not save the video on this device."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Video storage was interrupted."));
    });
  } catch (error) {
    URL.revokeObjectURL(previewUrl);
    if (error instanceof DOMException && error.name === "QuotaExceededError") throw new Error("This device is out of storage space. Choose a smaller video and try again.");
    throw error;
  } finally {
    db.close();
  }

  try {
    saveWallpaperSelection("uploaded-video");
  } catch (error) {
    const rollbackDb = await openWallpaperDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = rollbackDb.transaction(STORE_NAME, "readwrite");
        transaction.objectStore(STORE_NAME).delete("uploaded-video");
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    } finally { rollbackDb.close(); }
    URL.revokeObjectURL(previewUrl);
    throw error;
  }
  return previewUrl;
}

export async function migrateLegacyBrowserWallpaper(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  let legacyUrl: string | null = null;
  try { legacyUrl = window.localStorage.getItem("ukiyo.focus.background"); } catch { return null; }
  // The legacy value was an object URL, not an arbitrary remote URL. Restrict migration
  // to blob: URLs and retain the key unless the image is successfully saved in IndexedDB.
  if (!legacyUrl?.startsWith("blob:")) return null;
  try {
    const response = await fetch(legacyUrl);
    if (!response.ok) return null;
    const blob = await response.blob();
    const mime = ACCEPTED_TYPES.has(blob.type) ? blob.type : "image/webp";
    const file = new File([blob], "focus-background.webp", { type: mime });
    const url = await storeUploadedWallpaper(file);
    window.localStorage.removeItem("ukiyo.focus.background");
    return url;
  } catch {
    return null;
  }
}

export async function removeUploadedWallpaper(kind: "image" | "video" = "image"): Promise<void> {
  const previousSelection = kind === "video" ? "uploaded-video" : "uploaded";
  // Update the selected ID first so a blocked localStorage write never deletes the
  // underlying file while leaving the UI pointing at a missing upload.
  saveWallpaperSelection("none");
  let db: IDBDatabase;
  try {
    db = await openWallpaperDb();
  } catch (error) {
    try { saveWallpaperSelection(previousSelection); } catch { /* preserve the original storage error */ }
    throw error;
  }
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).delete(previousSelection);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Could not remove the local background."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Wallpaper removal was interrupted."));
    });
  } catch (error) {
    try { saveWallpaperSelection(previousSelection); } catch { /* keep the file; it can be recovered manually */ }
    throw error;
  } finally {
    db.close();
  }
}
