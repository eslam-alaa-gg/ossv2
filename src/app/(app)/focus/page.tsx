"use client";
/* eslint-disable @next/next/no-img-element */
import { ArrowDown, ArrowUp, Check, Eye, EyeOff, Image, Keyboard, Maximize2, Minimize2, Palette, Pause, Play, RotateCcw, Search, Settings2, SlidersHorizontal, Square, Volume2, X } from "lucide-react";
import type { CSSProperties } from "react";
import { FOCUS_THEME_PRESETS } from "@/lib/focus-theme";
import { BREAK_PRESETS, FOCUS_PRESETS, MAX_SESSION_MINUTES, MAX_SESSION_SECONDS, MODES, TIMER_STYLES, formatFocusTimer, type Mode, type SessionKind, type TimerStyle } from "@/lib/focus";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/providers";
import { Badge, Button, Card, EmptyState, cn, useUI } from "@/components/ui";
import { api, minutesLabel, useFetch } from "@/lib/client";
import { YouTubeMusicPlayer, type YouTubePlayerCardPayload } from "@/components/youtube-music";
import { AudiusPlayer, type AudiusPlayerCardPayload } from "@/components/audius";
import { StyledMusicPlayer } from "@/components/player-styles";
import { NowPlayingWidget } from "@/components/spotify";
import { FocusTimerDisplay, FocusTimerStylePreview } from "@/components/focus-timer-display";
import { FocusWallpaperPicker } from "@/components/focus-wallpaper-picker";
import { getSavedWallpaperSelection, loadSavedWallpaper, migrateLegacyBrowserWallpaper, saveWallpaperSelection, storeUploadedWallpaper, type FocusWallpaperSelection } from "@/lib/focus-wallpapers";

type Session = { id: string; mode: string; plannedSeconds: number; actualSeconds: number; status: string; startedAt: string; lastResumedAt?: string | null; pausedAt?: string | null };
type FocusData = { todayMinutes: number; weekMinutes: number; totalSessions: number; sessions: Session[]; running: (Session & { serverNow: number }) | null };

const FOCUS_ZONE_THEME_PRESETS = FOCUS_THEME_PRESETS.slice(0, 5);

type FocusBackgroundPanelProps = {
  selectedId: FocusWallpaperSelection;
  uploaded: boolean;
  uploadedVideo: boolean;
  onSelect: (id: FocusWallpaperSelection, url: string | null) => void;
  onUpload: (url: string) => void;
  onUploadVideo: (url: string) => void;
  onRemove: (kind: "image" | "video") => void;
  backgroundImage: string | null;
  backgroundVideo: string | null;
  backgroundOverlay: number;
  onBackgroundOverlayChange: (value: number) => void;
  onClose: () => void;
  t: (value: string) => string;
};

function FocusBackgroundPanel({
  selectedId, uploaded, uploadedVideo, onSelect, onUpload, onUploadVideo, onRemove,
  backgroundImage, backgroundVideo, backgroundOverlay, onBackgroundOverlayChange, onClose, t,
}: FocusBackgroundPanelProps) {
  return (
    <section role="dialog" aria-label={t("Focus Zone backgrounds")} className="absolute end-0 top-[calc(100%+10px)] z-[10020] flex max-h-[min(82dvh,760px)] w-[min(94vw,440px)] flex-col overflow-hidden rounded-[24px] border border-white/20 bg-[#101622]/75 text-white shadow-[0_24px_72px_rgba(0,0,0,.48)] ring-1 ring-white/10 backdrop-blur-3xl transition duration-200 ease-out motion-reduce:transition-none">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-3.5 py-3">
        <div className="min-w-0"><h2 className="text-sm font-semibold">{t("Focus Zone backgrounds")}</h2><p className="mt-1 text-[10px] leading-relaxed text-white/45">{t("Choose still images, shared SVG or MP4 scenes, or upload your own local image and video.")}</p></div>
        <button type="button" onClick={onClose} aria-label={t("Close")} className="grid size-8 shrink-0 place-items-center rounded-xl border border-white/10 text-white/65 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"><X className="size-4" /></button>
      </header>
      <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain p-3.5">
        <section className="rounded-xl border border-white/10 bg-white/[.045] p-3">
          <div className="mb-2 flex items-center justify-between gap-3"><label htmlFor="focus-background-overlay" className="text-xs font-medium text-white/80">{t("Background transparency & blur")}</label><span className="text-xs tabular-nums text-white/60">{backgroundOverlay}%</span></div>
          <input id="focus-background-overlay" type="range" min={0} max={80} step={2} value={backgroundOverlay} onChange={(event) => onBackgroundOverlayChange(Number(event.target.value))} className="w-full accent-white" />
          <p className="mt-1 text-[10px] text-white/40">{t("Controls the dim layer and blur over your selected Focus background.")}</p>
        </section>
        <FocusWallpaperPicker selectedId={selectedId} uploaded={uploaded} uploadedVideo={uploadedVideo} onSelect={onSelect} onUpload={onUpload} onUploadVideo={onUploadVideo} onRemove={onRemove} t={t} />
        {backgroundImage && <div className="overflow-hidden rounded-xl border border-white/10"><p className="border-b border-white/10 px-3 py-2 text-[10px] text-white/55">{t("Selected focus background preview")}</p><img src={backgroundImage} alt={t("Selected focus background preview")} className="max-h-36 w-full object-cover" /></div>}
        {backgroundVideo && <div className="overflow-hidden rounded-xl border border-white/10"><p className="border-b border-white/10 px-3 py-2 text-[10px] text-white/55">{t("Selected focus background preview")}</p><video src={backgroundVideo} muted loop playsInline controls className="max-h-36 w-full object-cover" /></div>}
      </div>
    </section>
  );
}

export default function FocusPage() {
  const { savePrefs, prefs, t, lang } = useApp();
  const { run, toast } = useUI();
  const { data, reload } = useFetch<FocusData>("/api/focus");
  const [mode, setMode] = useState<Mode>("focus");
  const [sessionKind, setSessionKind] = useState<SessionKind>("focus");
  const [minutes, setMinutes] = useState(25);
  const [durationOpen, setDurationOpen] = useState(false);
  const [durationDays, setDurationDays] = useState(0);
  const [durationHours, setDurationHours] = useState(0);
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(0);
  const [breakReady, setBreakReady] = useState(false);
  const [phase, setPhase] = useState<"idle" | "running" | "paused">("idle");
  const [remaining, setRemaining] = useState(25 * 60);
  const [sid, setSid] = useState<string | null>(null);
  const [planned, setPlanned] = useState(25 * 60);
  const [zen, setZen] = useState(false);
  const [ultraFocus, setUltraFocus] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showMusic, setShowMusic] = useState(true);
  const [showTimer, setShowTimer] = useState(true);
  const [showBackgrounds, setShowBackgrounds] = useState(true);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [layoutOrder, setLayoutOrder] = useState<("timer" | "music")[]>(["timer", "music"]);
  const [layoutReady, setLayoutReady] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [musicSearchOpen, setMusicSearchOpen] = useState(false);
  const [mixerOpen, setMixerOpen] = useState(false);
  const [focusMusicProvider, setFocusMusicProvider] = useState<"spotify" | "detection" | "youtube" | "audius">(prefs.dashboard.musicSource);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [backgroundVideo, setBackgroundVideo] = useState<string | null>(null);
  const [selectedWallpaperId, setSelectedWallpaperId] = useState<FocusWallpaperSelection>(null);
  const [hasUploadedWallpaper, setHasUploadedWallpaper] = useState(false);
  const [hasUploadedVideo, setHasUploadedVideo] = useState(false);
  const [backgroundOverlay, setBackgroundOverlay] = useState(prefs.focus.overlay);
  const [backgroundsOpen, setBackgroundsOpen] = useState(false);
  const [videoWallpaperFailed, setVideoWallpaperFailed] = useState(false);
  const focusOverlaysOpen = themeOpen || musicSearchOpen || mixerOpen || shortcutsOpen || layoutOpen || backgroundsOpen;
  const [timerStyle, setTimerStyle] = useState<TimerStyle>(prefs.focus.timerStyle);
  const focusTheme = FOCUS_ZONE_THEME_PRESETS.find((item) => item.id === prefs.focus.themePreset) ?? FOCUS_ZONE_THEME_PRESETS[0];
  const focusAccentRgb = [1, 3, 5].map((offset) => Number.parseInt(focusTheme.accent.slice(offset, offset + 2), 16)).join(", ");
  const focusAccentLuminance = (
    0.2126 * Number.parseInt(focusTheme.accent.slice(1, 3), 16) +
    0.7152 * Number.parseInt(focusTheme.accent.slice(3, 5), 16) +
    0.0722 * Number.parseInt(focusTheme.accent.slice(5, 7), 16)
  ) / 255;
  const focusAtmosphere = `radial-gradient(ellipse at 50% 32%, rgba(${focusAccentRgb}, .2), transparent 44%), radial-gradient(ellipse at 8% 92%, rgba(${focusAccentRgb}, .08), transparent 48%), linear-gradient(180deg, ${focusTheme.d.bg} 0%, #030509 100%)`;
  const focusThemeStyle = { "--accent": focusTheme.accent, "--accent-rgb": focusAccentRgb, "--on-accent": focusAccentLuminance > 0.68 ? "#171824" : "#ffffff", backgroundColor: focusTheme.d.bg, backgroundImage: focusAtmosphere } as CSSProperties;
  const focusPageStyle = focusThemeStyle;
  useEffect(() => { setTimerStyle(prefs.focus.timerStyle); }, [prefs.focus.timerStyle]);
  useEffect(() => { setFocusMusicProvider(prefs.dashboard.musicSource); }, [prefs.dashboard.musicSource]);
  const selectFocusMusicProvider = (provider: "spotify" | "detection" | "youtube" | "audius") => {
    setFocusMusicProvider(provider);
    setMixerOpen(false);
    void savePrefs({ dashboard: { ...prefs.dashboard, musicSource: provider } }).catch(() => toast("error", t("Could not save the music source.")));
  };
  useEffect(() => {
    if (!mixerOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && !target.closest("[data-focus-mixer], [data-focus-mixer-trigger]")) setMixerOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMixerOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mixerOpen]);
  useEffect(() => {
    if (FOCUS_ZONE_THEME_PRESETS.some((item) => item.id === prefs.focus.themePreset)) return;
    void savePrefs({ focus: { ...prefs.focus, themePreset: FOCUS_ZONE_THEME_PRESETS[0].id } }).catch(() => toast("error", t("Could not save the Focus appearance settings.")));
  }, [prefs.focus.themePreset, savePrefs, toast, t]);
  useEffect(() => { setBackgroundOverlay(prefs.focus.overlay); }, [prefs.focus.overlay]);
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (backgroundOverlay !== prefs.focus.overlay) {
        void savePrefs({ focus: { ...prefs.focus, overlay: backgroundOverlay } }).catch(() => toast("error", t("Could not save the Focus background settings.")));
      }
    }, 450);
    return () => window.clearTimeout(timeout);
  }, [backgroundOverlay, prefs.focus.overlay, savePrefs, toast, t]);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("oss.focus.zone.layout.v1");
      if (raw) {
        const saved = JSON.parse(raw) as { showControls?: boolean; showMusic?: boolean; showTimer?: boolean; showBackgrounds?: boolean; order?: ("timer" | "music")[] };
        if (typeof saved.showControls === "boolean") setShowControls(saved.showControls);
        if (typeof saved.showMusic === "boolean") setShowMusic(saved.showMusic);
        if (typeof saved.showTimer === "boolean") setShowTimer(saved.showTimer);
        if (typeof saved.showBackgrounds === "boolean") setShowBackgrounds(saved.showBackgrounds);
        if (Array.isArray(saved.order) && saved.order.length === 2 && saved.order.every((item) => item === "timer" || item === "music") && new Set(saved.order).size === 2) setLayoutOrder(saved.order);
      }
    } catch { /* Keep safe defaults when local preferences are unavailable. */ }
    setLayoutReady(true);
  }, []);
  useEffect(() => {
    if (!layoutReady) return;
    try { window.localStorage.setItem("oss.focus.zone.layout.v1", JSON.stringify({ showControls, showMusic, showTimer, showBackgrounds, order: layoutOrder })); }
    catch { /* The Focus Zone remains usable when storage is blocked. */ }
  }, [layoutReady, showControls, showMusic, showTimer, showBackgrounds, layoutOrder]);
  useEffect(() => {
    if (!sid) return;
    try { window.localStorage.setItem("oss.focus.session.meta.v1", JSON.stringify({ sessionId: sid, breakMinutes })); }
    catch { /* Session recovery continues from the server if local storage is unavailable. */ }
  }, [sid, breakMinutes]);
  useEffect(() => {
    const update = () => { setIsOnline(navigator.onLine); if (navigator.onLine) reload(); };
    setIsOnline(navigator.onLine);
    window.addEventListener("online", update); window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, [reload]);
  const moveLayoutItem = (item: "timer" | "music", direction: -1 | 1) => setLayoutOrder((current) => {
    const from = current.indexOf(item), to = from + direction;
    if (from < 0 || to < 0 || to >= current.length) return current;
    const next = [...current]; [next[from], next[to]] = [next[to], next[from]]; return next;
  });
  const endAt = useRef(0);
  const finishing = useRef(false);
  const starting = useRef(false);
  const transitioning = useRef(false);
  const restored = useRef(false);
  // Sessions this tab already ended locally. The restore effect below runs on every
  // [data, phase] change, so a stale /api/focus snapshot that still lists a just-ended
  // session as "running" would otherwise resurrect it once phase flips back to idle.
  const lastEndedSid = useRef<string | null>(null);
  // Failure of the final completion call must not make the 250ms interval retry in a tight loop.
  const nextCompleteAttempt = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let restoredUrl: string | null = null;
    const localSelection = getSavedWallpaperSelection();
    const selection = localSelection ?? "none";
    setSelectedWallpaperId(selection);
    setHasUploadedWallpaper(selection === "uploaded");
    setHasUploadedVideo(selection === "uploaded-video");
    void loadSavedWallpaper(selection).then(async (url) => {
      if (cancelled) { if (url?.startsWith("blob:")) URL.revokeObjectURL(url); return; }
      if (!url && localSelection === null) {
        url = await migrateLegacyBrowserWallpaper();
        if (!url) {
          const response = await fetch("/api/me/focus-background", { cache: "no-store" }).catch(() => null);
          if (response?.ok) {
            const blob = await response.blob();
            url = await storeUploadedWallpaper(new File([blob], "focus-background", { type: blob.type || "image/jpeg" }));
          }
        }
      }
      restoredUrl = url;
      if (url) {
        const communityVideo = selection.startsWith("community:") && /\.mp4$/i.test(selection.slice("community:".length));
        if (selection === "uploaded-video" || communityVideo) { setBackgroundVideo(url); setBackgroundImage(null); }
        else { setBackgroundImage(url); setBackgroundVideo(null); }
      } else if (selection === "uploaded" || selection === "uploaded-video" || selection.startsWith("community:")) {
        try { saveWallpaperSelection("none"); } catch { /* Storage may be unavailable. */ }
        setSelectedWallpaperId("none");
        setHasUploadedWallpaper(false);
        setHasUploadedVideo(false);
      }
    }).catch(() => { if (!cancelled) toast("error", t("Could not restore the saved Focus background.")); });
    return () => { cancelled = true; if (restoredUrl?.startsWith("blob:")) URL.revokeObjectURL(restoredUrl); };
  }, [toast, t]);
  useEffect(() => () => {
    if (backgroundImage?.startsWith("blob:")) URL.revokeObjectURL(backgroundImage);
  }, [backgroundImage]);
  useEffect(() => () => {
    if (backgroundVideo?.startsWith("blob:")) URL.revokeObjectURL(backgroundVideo);
  }, [backgroundVideo]);

  // restore a session that is still running on the server (e.g. after reload)
  useEffect(() => {
    if (!data?.running || restored.current || phase !== "idle") return;
    const pending = data.running;
    if (pending.status !== "running" && pending.status !== "paused") return;
    if (pending.id === lastEndedSid.current) return;
    restored.current = true;
    const r = pending;
    try {
      const savedMeta = window.localStorage.getItem("oss.focus.session.meta.v1");
      if (savedMeta) {
        const parsed = JSON.parse(savedMeta) as { sessionId?: string; breakMinutes?: number };
        if (parsed.sessionId === r.id && typeof parsed.breakMinutes === "number" && [0, 5, 10, 15, 20].includes(parsed.breakMinutes)) setBreakMinutes(parsed.breakMinutes);
      }
    } catch { /* Server session data remains authoritative if local metadata is unavailable. */ }
    const elapsed = Math.min(r.plannedSeconds, r.actualSeconds + (r.status === "running" ? Math.max(0, Math.floor((r.serverNow - new Date(r.lastResumedAt ?? r.startedAt).getTime()) / 1000)) : 0));
    const restoredMode = r.mode as Mode;
    const isStopwatchSession = restoredMode === "stopwatch";
    const left = Math.max(0, r.plannedSeconds - elapsed);
    setSid(r.id); setPlanned(r.plannedSeconds); setMode(restoredMode); setSessionKind(isStopwatchSession ? "stopwatch" : restoredMode === "short_break" || restoredMode === "long_break" ? "break" : "focus"); setMinutes(Math.round(r.plannedSeconds / 60)); setRemaining(isStopwatchSession ? elapsed : left); endAt.current = isStopwatchSession ? performance.now() - elapsed * 1000 : performance.now() + left * 1000; setPhase(r.status === "paused" ? "paused" : "running");
  }, [data, phase]);

  const complete = useCallback(async (id: string) => {
    if (finishing.current || transitioning.current) return;
    // Back off when the completion request fails (offline, 409, …): the interval
    // fires every 250ms and would otherwise hammer the API until it recovers.
    if (Date.now() < nextCompleteAttempt.current) return;
    nextCompleteAttempt.current = Date.now() + 5000;
    finishing.current = true;
    const r = await run(() => api<{ xp: number; unlocked: string[] }>(`/api/focus/${id}`, { body: { action: "complete" } }));
    if (!r) { finishing.current = false; return; }
    nextCompleteAttempt.current = 0;
    lastEndedSid.current = id;
    toast("success", r.xp ? ` ${t("Focus session complete")} · +${r.xp} XP` : t("Session complete"));
    r.unlocked.forEach((u) => toast("success", t(u)));
    setPhase("idle"); setSid(null);
    if (sessionKind === "focus" && breakMinutes > 0) setBreakReady(true);
    const resetSeconds = mode === "stopwatch" ? 0 : minutes * 60;
    setRemaining(resetSeconds); setPlanned(mode === "stopwatch" ? MAX_SESSION_SECONDS : resetSeconds);
    endAt.current = 0; finishing.current = false; reload();
  }, [run, toast, minutes, mode, reload, sessionKind, breakMinutes]);

  useEffect(() => {
    if (phase !== "running") return;
    const i = setInterval(() => {
      if (mode === "stopwatch") {
        const elapsed = Math.min(MAX_SESSION_SECONDS, Math.max(0, Math.floor((performance.now() - endAt.current) / 1000)));
        setRemaining(elapsed);
        if (elapsed >= MAX_SESSION_SECONDS && sid) complete(sid);
        return;
      }
      const left = Math.max(0, Math.ceil((endAt.current - performance.now()) / 1000));
      setRemaining(left);
      if (left === 0 && sid) complete(sid);
    }, 250);
    return () => clearInterval(i);
  }, [phase, sid, complete, mode]);

  useEffect(() => {
    const originalTitle = document.title;
    if (phase === "running") document.title = `${formatFocusTimer(remaining)} · ${t(mode === "stopwatch" ? "Stopwatch" : sessionKind === "break" ? "Break" : "Focus")}`;
    return () => { document.title = originalTitle; };
  }, [phase, remaining, mode, sessionKind]);

  // Keep Zen Mode active when the browser temporarily exits native fullscreen to show a file picker.
  // The immersive layout remains usable in-page; the explicit Exit control and Escape shortcut
  // still leave Zen Mode intentionally.


  const applyDuration = (m: number, kind: SessionKind = sessionKind, allowActiveTransition = false) => {
    if (phase !== "idle" && !allowActiveTransition) return;
    const value = Math.min(MAX_SESSION_MINUTES, Math.max(1, Math.round(m) || 1));
    setMinutes(value); setRemaining(value * 60); setPlanned(value * 60);
    setDurationDays(Math.floor(value / 1440)); setDurationHours(Math.floor((value % 1440) / 60)); setDurationMinutes(value % 60);
    if (kind === "break") setMode(value <= 10 ? "short_break" : "long_break");
    else if (kind === "focus") setMode(value === 25 ? "focus" : "custom");
  };
  const setDuration = (m: number) => applyDuration(m);
  const pickSessionKind = (kind: SessionKind) => {
    if (phase !== "idle") return;
    setSessionKind(kind); setDurationOpen(false);
    if (kind === "stopwatch") { setMode("stopwatch"); setMinutes(MAX_SESSION_MINUTES); setPlanned(MAX_SESSION_SECONDS); setRemaining(0); return; }
    applyDuration(kind === "break" ? 5 : 25, kind);
  };

  async function selectTimerStyle(style: TimerStyle) {
    setTimerStyle(style);
    try {
      await savePrefs({ focus: { ...prefs.focus, timerStyle: style } });
    } catch {
      toast("error", t("Could not save the timer style. Please try again."));
    }
  }

  function handleWallpaperSelect(id: FocusWallpaperSelection, url: string | null) {
    const isCommunityVideo = typeof id === "string" && id.startsWith("community:") && /\.mp4$/i.test(id.slice("community:".length));
    setSelectedWallpaperId(id);
    setHasUploadedWallpaper(false);
    setHasUploadedVideo(false);
    setBackgroundImage(isCommunityVideo ? null : url);
    setBackgroundVideo(isCommunityVideo ? url : null);
    setVideoWallpaperFailed(false);
  }

  function handleUploadedWallpaper(url: string) {
    setSelectedWallpaperId("uploaded");
    setHasUploadedWallpaper(true);
    setHasUploadedVideo(false);
    setBackgroundImage(url);
    setBackgroundVideo(null);
    setVideoWallpaperFailed(false);
  }

  function handleUploadedVideo(url: string) {
    setSelectedWallpaperId("uploaded-video");
    setHasUploadedWallpaper(false);
    setHasUploadedVideo(true);
    setBackgroundImage(null);
    setBackgroundVideo(url);
    setVideoWallpaperFailed(false);
  }

  function handleRemoveUploadedWallpaper(kind: "image" | "video") {
    setSelectedWallpaperId("none");
    setHasUploadedWallpaper(false);
    setHasUploadedVideo(false);
    if (kind === "video") setBackgroundVideo(null);
    else setBackgroundImage(null);
    setVideoWallpaperFailed(false);
  }

  function closeFocusOverlays() {
    setBackgroundsOpen(false);
    setThemeOpen(false);
    setMusicSearchOpen(false);
    setMixerOpen(false);
    setShortcutsOpen(false);
    setLayoutOpen(false);
    setDurationOpen(false);
  }

  async function start() {
    // Guard click + keyboard shortcut races before the request reaches the API.
    if (starting.current || phase !== "idle") return;
    starting.current = true;
    setBreakReady(false);
    try {
      const sessionMinutes = mode === "stopwatch" ? MAX_SESSION_MINUTES : minutes;
      const r = await run(() => api<{ session: Session }>("/api/focus", { body: { mode, minutes: sessionMinutes,  } }));
      if (!r) return;
      finishing.current = false;
      setSid(r.session.id);
      setPlanned(sessionMinutes * 60);
      setRemaining(mode === "stopwatch" ? 0 : sessionMinutes * 60);
      endAt.current = mode === "stopwatch" ? performance.now() : performance.now() + sessionMinutes * 60000;
      setDurationOpen(false);
      setPhase("running");
    } finally {
      starting.current = false;
    }
  }
  const pause = async () => {
    if (!sid || phase !== "running" || transitioning.current || finishing.current) return;
    transitioning.current = true;
    try {
      const result = await run(() => api<{ session: Session }>(`/api/focus/${sid}`, { body: { action: "pause" } }));
      if (!result) return;
      setRemaining(mode === "stopwatch" ? result.session.actualSeconds : Math.max(0, result.session.plannedSeconds - result.session.actualSeconds));
      setPhase("paused"); reload();
    } finally { transitioning.current = false; }
  };
  const resume = async () => {
    if (!sid || phase !== "paused" || transitioning.current || finishing.current) return;
    transitioning.current = true;
    try {
      const result = await run(() => api(`/api/focus/${sid}`, { body: { action: "resume" } }));
      if (!result) return;
      endAt.current = mode === "stopwatch" ? performance.now() - remaining * 1000 : performance.now() + remaining * 1000; setPhase("running"); reload();
    } finally { transitioning.current = false; }
  };
  async function end(reset = false): Promise<boolean> {
    if (transitioning.current || finishing.current) return false;
    transitioning.current = true;
    try {
      if (sid) {
        const action = mode === "stopwatch" && !reset ? "complete" : "end";
        const activeSeconds = mode === "stopwatch" ? remaining : Math.max(0, planned - remaining);
        const result = await run(() => api(`/api/focus/${sid}`, { body: { action, activeSeconds } }), reset ? undefined : t("Session ended — time so far was recorded"));
        if (!result) return false;
      }
      lastEndedSid.current = sid;
      setPhase("idle"); setSid(null);
      const resetSeconds = mode === "stopwatch" ? 0 : minutes * 60;
      setRemaining(resetSeconds); setPlanned(mode === "stopwatch" ? MAX_SESSION_SECONDS : resetSeconds);
      endAt.current = 0; reload();
      return true;
    } finally { transitioning.current = false; }
  }

  async function skipPhase() {
    if (phase === "idle" || sessionKind === "stopwatch" || !(await end(true))) return;
    const nextKind: SessionKind = sessionKind === "break" ? "focus" : "break";
    setSessionKind(nextKind);
    // end(true) schedules the idle state update, but this callback still closes over
    // the previous phase. Allow this one intentional transition to apply its preset.
    applyDuration(nextKind === "break" ? 5 : 25, nextKind, true);
  }

  async function startPlannedBreak() {
    if (phase !== "idle" || breakMinutes < 1 || starting.current) return;
    starting.current = true;
    try {
      const breakMode = breakMinutes <= 10 ? "short_break" : "long_break";
      const r = await run(() => api<{ session: Session }>("/api/focus", { body: { mode: breakMode, minutes: breakMinutes,  } }));
      if (!r) return;
      setMode(breakMode); setSessionKind("break"); setMinutes(breakMinutes);
      setSid(r.session.id); setPlanned(breakMinutes * 60); setRemaining(breakMinutes * 60);
      endAt.current = performance.now() + breakMinutes * 60000;
      setBreakReady(false); setPhase("running");
    } finally { starting.current = false; }
  }

  async function exitFocus() {
    if (phase !== "idle" && !(await end(false))) return;
    if (zen) await toggleZen();
  }
  async function toggleZen() {
    closeFocusOverlays();
    if (!zen) {
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      } catch { /* Keep immersive in-page mode if fullscreen is unavailable. */ }
      setZen(true);
    } else {
      setZen(false);
      if (document.fullscreenElement) {
        try { await document.exitFullscreen(); } catch { /* browser may already have exited */ }
      }
    }
  }

  const keyboardActions = useRef({
    phase, zen, shortcutsOpen, durationOpen, anyPanelOpen: false, start: () => {}, pause: () => {}, resume: () => {}, skipPhase: () => {}, exitFocus: () => {}, closeShortcuts: () => {}, closeDuration: () => {}, closeAllPanels: () => {}, toggleZen: () => {},
  });
  useEffect(() => {
    keyboardActions.current = {
      phase, zen, shortcutsOpen, durationOpen, anyPanelOpen: focusOverlaysOpen, start: () => { void start(); }, pause, resume, skipPhase: () => { void skipPhase(); }, exitFocus: () => { void exitFocus(); }, closeShortcuts: () => setShortcutsOpen(false), closeDuration: () => setDurationOpen(false), closeAllPanels: () => closeFocusOverlays(), toggleZen: () => { void toggleZen(); },
    };
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (target instanceof HTMLElement && target.closest("button, a") && event.key !== "Escape") return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const actions = keyboardActions.current;
      if (event.key === "Escape" && actions.durationOpen) {
        actions.closeDuration();
      } else if (event.key === "Escape" && actions.shortcutsOpen) {
        actions.closeShortcuts();
      } else if (event.key === "Escape" && actions.anyPanelOpen) {
        actions.closeAllPanels();
      } else if (event.code === "Space") {
        event.preventDefault();
        if (actions.phase === "idle") actions.start();
        else if (actions.phase === "running") actions.pause();
        else actions.resume();
      } else if (event.key.toLowerCase() === "s") {
        actions.skipPhase();
      } else if (event.key.toLowerCase() === "e") {
        actions.exitFocus();
      } else if (event.key.toLowerCase() === "f" || (event.key === "Escape" && actions.zen)) {
        actions.toggleZen();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
  useEffect(() => {
    const active = data?.running;
    if (!active || active.id !== sid || phase !== "running") return;
    const elapsed = Math.min(active.plannedSeconds, active.actualSeconds + Math.max(0, Math.floor((active.serverNow - new Date(active.lastResumedAt ?? active.startedAt).getTime()) / 1000)));
    const left = Math.max(0, active.plannedSeconds - elapsed);
    setRemaining(mode === "stopwatch" ? elapsed : left);
    endAt.current = mode === "stopwatch" ? performance.now() - elapsed * 1000 : performance.now() + left * 1000;
  }, [data?.running?.id, data?.running?.serverNow, sid, phase, mode]);

  const pct = mode === "stopwatch" ? 0 : planned ? ((planned - remaining) / planned) * 100 : 0;
  const timerText = formatFocusTimer(remaining);
  const timer = (
    <div className="flex w-full flex-col items-center gap-5">
      <div className={cn("w-full", timerStyle === "focus-style-13" || timerStyle === "focus-style-14" ? "max-w-[540px]" : "max-w-[380px]")}>
        <FocusTimerDisplay
          style={timerStyle}
          time={timerText}
          label={t(MODES.find((m) => m.value === mode)?.label ?? "Focus")}
          percent={pct}
          phase={phase}
          countUp={mode === "stopwatch"}
          reducedMotion={prefs.theme.reducedMotion}
          mode={mode}
          sessions={data?.sessions ?? []}
          activeStartedAt={phase !== "idle" && data?.running?.id === sid ? data?.running?.startedAt ?? null : null}
          locale={lang === "ar" ? "ar-EG" : "en-US"}
          timeUnitLabels={{ hours: t("Hours"), minutes: t("Minutes"), seconds: t("Seconds") }}
          sessionTabs={{ pomodoro: t("Pomodoro"), shortBreak: t("Short Break"), longBreak: t("Long Break") }}
          sessionModeLabels={{ focus: t("Focus"), custom: t("Custom Focus"), short_break: t("Short Break"), long_break: t("Long Break"), stopwatch: t("Stopwatch") }}
          readyLabel={t("Ready")}
          controlLabels={{ start: t("Start"), pause: t("Pause"), resume: t("Resume"), reset: t("Reset"), settings: t("Focus Zone appearance"), fullscreen: t("Fullscreen focus mode") }}
          onPrimaryAction={() => { if (phase === "idle") void start(); else if (phase === "running") pause(); else resume(); }}
          onReset={() => void end(true)}
          onOpenSettings={() => setThemeOpen(true)}
          onToggleFullscreen={() => void toggleZen()}
        />
      </div>
      {(!zen || showControls) && phase === "idle" && <div className="flex flex-wrap items-center justify-center gap-2.5" role="group" aria-label={t("Session type")}>
        {([{ value: "focus", label: "Focus" }, { value: "stopwatch", label: "Stopwatch" }] as const).map((item) => <button key={item.value} type="button" onClick={() => pickSessionKind(item.value)} aria-pressed={sessionKind === item.value} className={cn("min-h-10 rounded-full border px-4 py-2 text-xs font-medium transition", sessionKind === item.value ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]" : "border-line bg-card/50 text-muted hover:bg-card")}>{t(item.label)}</button>)}
      </div>}
      {(!zen || showControls) && <div className="mt-3 flex w-full max-w-[440px] flex-wrap items-center justify-center gap-3 sm:gap-4">
        {phase === "idle" && <Button variant="primary" className="h-12 min-w-[112px] px-6 text-sm" onClick={start}><Play className="size-5" /> {t("Start")}</Button>}
        {phase === "idle" && sessionKind !== "stopwatch" && <div className="relative" data-focus-overlay-safe>
          <Button className="h-12 min-w-[112px] px-4 text-sm" onClick={() => setDurationOpen((open) => !open)} aria-expanded={durationOpen} aria-haspopup="dialog"><SlidersHorizontal className="size-4" /> {t("Duration")} <span className="text-xs opacity-70">{minutes >= 1440 ? `${Math.floor(minutes / 1440)}d ${Math.floor((minutes % 1440) / 60)}h ${minutes % 60}m` : minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`}</span></Button>
          {durationOpen && <>
            <button type="button" aria-label={t("Close duration picker")} onClick={() => setDurationOpen(false)} className="fixed inset-0 z-[150] cursor-default" />
            <div role="dialog" aria-label={t("Choose session duration")} className={`absolute ${zen ? "bottom-[calc(100%+10px)]" : "top-[calc(100%+10px)]"} left-1/2 z-[151] w-[min(90vw,340px)] -translate-x-1/2 rounded-2xl border border-white/15 bg-[#101622]/95 p-4 text-white shadow-2xl backdrop-blur-3xl`} onClick={(event) => event.stopPropagation()}>
              <div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold">{t("Choose duration")}</p><button type="button" onClick={() => setDurationOpen(false)} aria-label={t("Close")} className="rounded-lg p-1 text-white/60 hover:bg-white/10"><X className="size-4" /></button></div>
              <div className="grid grid-cols-3 gap-2">{(sessionKind === "break" ? BREAK_PRESETS : FOCUS_PRESETS).map((preset) => <button key={preset} type="button" onClick={() => { setDuration(preset); setDurationOpen(false); }} aria-pressed={minutes === preset} className={cn("rounded-xl border px-2 py-3 text-xs font-medium", minutes === preset ? "border-white/70 bg-white/15 text-white" : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10")}>{preset === 120 ? t("2 hours") : `${preset} ${t("minutes")}`}</button>)}</div>
              <div className="mt-4 border-t border-white/10 pt-3"><p className="mb-2 text-xs font-medium text-white/65">{t("Custom duration")}</p><div className="grid grid-cols-3 gap-2">{[{label:"Days",value:durationDays,set:setDurationDays,max:1},{label:"Hours",value:durationHours,set:setDurationHours,max:23},{label:"Minutes",value:durationMinutes,set:setDurationMinutes,max:59}].map((part) => <label key={part.label} className="min-w-0 text-[11px] text-white/60">{t(part.label)}<input type="number" inputMode="numeric" min={0} max={part.max} value={part.value} onChange={(event) => part.set(Math.min(part.max, Math.max(0, Number(event.target.value) || 0)))} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-center text-sm text-white outline-none focus:border-white/40" /></label>)}</div><p className="mt-2 text-[10px] text-white/40">{t("Maximum duration: 1 day.")}</p><div className="mt-3 rounded-xl border border-white/10 bg-white/[.04] p-3"><label className="flex items-center justify-between gap-3 text-xs font-medium text-white/75"><span>{t("Add break time")}</span><input type="checkbox" checked={breakMinutes > 0} onChange={(event) => { setBreakMinutes(event.target.checked ? 5 : 0); if (!event.target.checked) setBreakReady(false); }} className="size-4 accent-white" /></label>{breakMinutes > 0 && <label className="mt-3 flex items-center justify-between gap-3 text-xs text-white/60">{t("Break duration")}<select value={breakMinutes} onChange={(event) => setBreakMinutes(Number(event.target.value))} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-white"><option value={5}>5 {t("minutes")}</option><option value={10}>10 {t("minutes")}</option><option value={15}>15 {t("minutes")}</option><option value={20}>20 {t("minutes")}</option></select></label>}</div><Button variant="primary" className="mt-3 w-full" disabled={durationDays * 1440 + durationHours * 60 + durationMinutes < 1 || durationDays * 1440 + durationHours * 60 + durationMinutes > MAX_SESSION_MINUTES} onClick={() => { setDuration(durationDays * 1440 + durationHours * 60 + durationMinutes); setDurationOpen(false); }}>{t("Apply duration")}</Button></div>
            </div>
          </>}
        </div>}
        {(!zen || showControls) && phase === "running" && <Button className="h-12 min-w-[112px] px-5" onClick={pause}><Pause className="size-5" /> {t("Pause")}</Button>}
        {(!zen || showControls) && phase === "paused" && <Button variant="primary" className="h-12 min-w-[112px] px-5" onClick={resume}><Play className="size-5" /> {t("Resume")}</Button>}
        {(!zen || showControls) && phase !== "idle" && <Button className="h-12 min-w-[112px] px-5" onClick={() => end(false)}><Square className="size-4" /> {t("End")}</Button>}
        {(!zen || showControls) && phase !== "idle" && <Button variant="ghost" className="h-12 min-w-[112px] px-5" onClick={() => end(true)} aria-label={t("Reset")}><RotateCcw className="size-4" /> {t("Reset")}</Button>}
      </div>}
      {(!zen || showControls) && phase === "idle" && breakReady && <div className="mt-5 flex flex-col items-center gap-2 rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent)]/10 p-3"><p className="text-xs text-muted">{t("Your planned break is ready.")}</p><Button variant="primary" className="h-10 px-5" onClick={() => void startPlannedBreak()}><Play className="size-4" /> {t("Start break")} · {breakMinutes}m</Button></div>}
      {(!zen || showControls) && phase !== "idle" && <p className="mt-4 max-w-sm text-center text-xs text-faint">{t("Rewards are only granted when the full duration has elapsed on the server.")}</p>}
    </div>
  );

  if (zen) return (
    <main className="focus-zone-surface fixed inset-0 z-[9999] isolate h-[100dvh] w-screen overflow-hidden bg-[#05070c] text-white" data-reduced-motion={prefs.theme.reducedMotion ? "true" : "false"} style={focusThemeStyle}>
      {backgroundVideo && !prefs.theme.reducedMotion && !videoWallpaperFailed ? <video src={backgroundVideo} autoPlay muted loop playsInline preload="metadata" aria-hidden className="absolute inset-0 h-full w-full object-cover object-center" onError={() => setVideoWallpaperFailed(true)} /> : backgroundImage ? <img src={backgroundImage} alt="" className="absolute inset-0 h-full w-full object-cover object-center" aria-hidden /> : <div className="absolute inset-0" style={{ backgroundImage: focusAtmosphere }} />}
      <div className="absolute inset-0 z-[1] bg-black" style={{ backgroundColor: `rgba(0,0,0,${backgroundOverlay / 100})`, backgroundImage: `linear-gradient(145deg, rgba(${focusAccentRgb}, .08), transparent 58%)`, backdropFilter: `blur(${Math.round(backgroundOverlay / 10)}px)` }} aria-hidden />
      {focusOverlaysOpen && <button type="button" aria-label={t("Close open panel")} onClick={closeFocusOverlays} className="absolute inset-0 z-30 cursor-default bg-transparent" />}
      <div className="absolute inset-x-0 top-0 z-50 flex items-center justify-between gap-2 p-2 pt-[max(.5rem,env(safe-area-inset-top))] sm:p-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="hidden rounded-full border border-white/15 bg-black/25 px-3 py-1.5 text-[10px] font-semibold text-white/75 backdrop-blur-xl sm:inline-flex">{ultraFocus ? t("Ultra Focus") : t("Focus Zone")}</span>
          {ultraFocus && <button type="button" onClick={() => { setUltraFocus(false); setShowControls(true); }} className="grid size-9 place-items-center rounded-xl border border-white/20 bg-black/35 text-white backdrop-blur-xl" aria-label={t("Show focus controls")}><Eye className="size-4" /></button>}
        </div>
        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
        {!ultraFocus && <>
        {showBackgrounds && <div className="relative">
          <button type="button" onClick={() => { setBackgroundsOpen((value) => !value); setThemeOpen(false); setMusicSearchOpen(false); setMixerOpen(false); setShortcutsOpen(false); setLayoutOpen(false); }} aria-label={t("Focus Zone backgrounds")} aria-expanded={backgroundsOpen} className="grid size-8 sm:size-9 place-items-center rounded-lg sm:rounded-xl border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"><Image className="size-4" /></button>
          {backgroundsOpen && <FocusBackgroundPanel selectedId={selectedWallpaperId} uploaded={hasUploadedWallpaper} uploadedVideo={hasUploadedVideo} onSelect={handleWallpaperSelect} onUpload={handleUploadedWallpaper} onUploadVideo={handleUploadedVideo} onRemove={handleRemoveUploadedWallpaper} backgroundImage={backgroundImage} backgroundVideo={backgroundVideo} backgroundOverlay={backgroundOverlay} onBackgroundOverlayChange={setBackgroundOverlay} onClose={() => setBackgroundsOpen(false)} t={t} />}
        </div>}
        <div className="relative">
          <button type="button" onClick={() => { setThemeOpen(v => !v); setBackgroundsOpen(false); setMusicSearchOpen(false); setMixerOpen(false); setShortcutsOpen(false); setLayoutOpen(false); }} aria-label={t("Focus settings")} aria-expanded={themeOpen} className="grid size-8 sm:size-9 place-items-center rounded-lg sm:rounded-xl border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15"><Palette className="size-4" /></button>
          {themeOpen && <div role="dialog" aria-label={t("Focus Zone appearance")} className="absolute end-0 top-[calc(100%+10px)] z-[10010] max-h-[min(82dvh,680px)] w-[min(92vw,360px)] overflow-y-auto rounded-[24px] border border-white/20 bg-[#101622]/75 p-3.5 text-white shadow-[0_24px_72px_rgba(0,0,0,.42)] ring-1 ring-white/10 backdrop-blur-3xl transition duration-200 ease-out motion-reduce:transition-none">
            <div className="mb-3 flex items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">{t("Focus Zone appearance")}</h2><p className="mt-1 max-w-[250px] text-[10px] leading-relaxed text-white/45">{t("These settings only affect Focus Zone.")}</p></div><button type="button" onClick={() => setThemeOpen(false)} aria-label={t("Close")} className="rounded-xl p-2 text-white/65 hover:bg-white/10"><X className="size-4" /></button></div>
            <section className="pt-1" aria-label={t("Timer style")}>
              <p className="mb-2 text-[11px] font-semibold text-white/65">{t("Timer style")}</p>
              <div className="grid max-h-[min(48dvh,420px)] grid-cols-2 gap-2 overflow-y-auto overscroll-contain pe-1 sm:max-h-[min(52dvh,480px)]">
                {TIMER_STYLES.map((item) => {
                  const selected = timerStyle === item.value;
                  return <button key={item.value} type="button" onClick={() => void selectTimerStyle(item.value)} aria-pressed={selected}
                    className={cn("focus-timer-style-option flex min-h-[86px] min-w-0 flex-col items-center justify-center gap-2 rounded-xl border px-2 py-2.5 text-[10px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80", selected ? "is-selected border-[var(--accent)]/70 bg-[var(--accent)]/10 text-white shadow-[0_0_22px_rgba(var(--accent-rgb),.18)]" : "border-white/10 bg-white/5 text-white/65 hover:border-white/25 hover:bg-white/10")}>
                    <span className="focus-timer-preview-wrap"><FocusTimerStylePreview style={item.value} time={timerText} percent={pct} />{selected && <span className="focus-timer-selected-mark"><Check className="size-3" aria-hidden="true" /></span>}</span>
                    <span className="w-full truncate text-center leading-tight">{t(item.label)}</span>
                  </button>;
                })}
              </div>
            </section>
            <section className="mt-4 border-t border-white/10 pt-3" aria-label={t("Color theme")}>
              <p className="mb-2 text-[11px] font-semibold text-white/65">{t("Color theme")}</p>
              <div className="grid grid-cols-2 gap-2">
                {FOCUS_ZONE_THEME_PRESETS.map((item) => {
                  const selected = prefs.focus.themePreset === item.id;
                  return <button key={item.id} type="button" onClick={() => void savePrefs({ focus: { ...prefs.focus, themePreset: item.id } })} aria-pressed={selected}
                    style={{ backgroundImage: `radial-gradient(ellipse at 100% 0%, ${item.accent}30, transparent 68%)` }}
                    className={cn("flex min-h-[58px] items-center gap-2 rounded-xl border px-2.5 py-2 text-start transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80", selected ? "border-[var(--accent)]/70 bg-white/[.08] text-white shadow-[0_0_22px_rgba(var(--accent-rgb),.12)]" : "border-white/10 bg-white/[.035] text-white/70 hover:border-white/25 hover:bg-white/[.07]")}>
                    <span className="size-7 shrink-0 rounded-lg border border-white/20" style={{ background: `linear-gradient(145deg, ${item.accent}, ${item.d.bg})`, boxShadow: `0 0 16px ${item.accent}55` }} />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium">{t(item.name)}</span>
                    {selected && <Check className="size-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />}
                  </button>;
                })}
              </div>
            </section>


          </div>}
        </div>
        <label className="sr-only" htmlFor="focus-music-source">{t("Music source")}</label>
        <select id="focus-music-source" aria-label={t("Music source")} value={focusMusicProvider} onChange={(event) => { setMusicSearchOpen(false); selectFocusMusicProvider(event.target.value as "spotify" | "detection" | "youtube" | "audius"); }} className="h-8 max-w-[104px] rounded-lg border border-white/15 bg-[#101622]/85 px-1.5 text-[10px] text-white shadow backdrop-blur-2xl sm:h-9 sm:max-w-[140px] sm:rounded-xl sm:px-2 sm:text-xs">
          <option value="spotify">Spotify</option><option value="detection">{t("Music Detection")}</option><option value="youtube">YouTube Music</option><option value="audius">Audius</option>
        </select>
        {(focusMusicProvider === "youtube" || focusMusicProvider === "audius") && <button type="button" onClick={() => { setMusicSearchOpen((value) => !value); setMixerOpen(false); setBackgroundsOpen(false); setThemeOpen(false); setShortcutsOpen(false); setLayoutOpen(false); }} aria-label={t("Search music")} aria-expanded={musicSearchOpen} className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15 sm:size-9"><Search className="size-4" /></button>}
        <button type="button" onClick={() => { setShortcutsOpen(v => !v); setBackgroundsOpen(false); setThemeOpen(false); setMusicSearchOpen(false); setMixerOpen(false); setLayoutOpen(false); }} aria-label={t("Keyboard shortcuts")} aria-expanded={shortcutsOpen} className="hidden xl:grid size-9 sm:size-10 place-items-center rounded-xl sm:rounded-2xl border border-white/15 bg-black/25 text-white shadow-lg backdrop-blur-2xl transition hover:bg-white/15"><Keyboard className="size-5" /></button>
        {!ultraFocus && <button type="button" onClick={() => { setLayoutOpen((value) => !value); setBackgroundsOpen(false); setThemeOpen(false); setMusicSearchOpen(false); setMixerOpen(false); setShortcutsOpen(false); }} aria-label={t("Arrange focus layout")} aria-expanded={layoutOpen} className="grid size-8 place-items-center rounded-lg border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15 sm:size-9"><Settings2 className="size-4" /></button>}
        <button type="button" onClick={() => { setUltraFocus(true); setLayoutOpen(false); closeFocusOverlays(); }} aria-label={t("Ultra Focus mode")} className="grid size-8 place-items-center rounded-lg border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15 sm:size-9"><EyeOff className="size-4" /></button>
        </>}
        <button type="button" onClick={() => void toggleZen()} aria-label={t("Exit fullscreen focus")} className="grid size-8 sm:size-9 place-items-center rounded-lg sm:rounded-xl border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15"><Minimize2 className="size-4" /></button>
        </div>
      </div>
      {layoutOpen && !ultraFocus && <section role="dialog" aria-label={t("Focus layout settings")} className="absolute end-3 top-14 z-[10010] w-[min(90vw,320px)] rounded-[22px] border border-white/20 bg-[#101622]/75 p-3 text-white shadow-[0_24px_72px_rgba(0,0,0,.42)] ring-1 ring-white/10 backdrop-blur-3xl transition duration-200 ease-out motion-reduce:transition-none sm:end-4 sm:top-16">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-xs font-semibold">{t("Arrange your focus space")}</h2><button type="button" onClick={() => setLayoutOpen(false)} aria-label={t("Close")}><X className="size-4 text-white/60" /></button></div>

        <div className="space-y-2 text-xs">{([{ id: "timer", label: "Timer", visible: showTimer, set: setShowTimer }, { id: "controls", label: "Session controls", visible: showControls, set: setShowControls }, { id: "music", label: "Music player", visible: showMusic, set: setShowMusic }, { id: "backgrounds", label: "Focus Zone backgrounds button", visible: showBackgrounds, set: setShowBackgrounds }] as const).map((item) => <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2"><span>{t(item.label)}</span><button type="button" onClick={() => item.set(!item.visible)} aria-label={t(item.visible ? "Hide element" : "Show element")} aria-pressed={item.visible} className="grid size-8 place-items-center rounded-lg hover:bg-white/10">{item.visible ? <Eye className="size-4" /> : <EyeOff className="size-4 text-white/45" />}</button></div>)}
          {layoutOrder.map((item, index) => <div key={item} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2"><span>{t(item === "timer" ? "Timer position" : "Music position")}</span><div className="flex gap-1"><button type="button" disabled={index === 0} onClick={() => moveLayoutItem(item, -1)} aria-label={t("Move up")} className="grid size-7 place-items-center rounded-md hover:bg-white/10 disabled:opacity-25"><ArrowUp className="size-3.5" /></button><button type="button" disabled={index === layoutOrder.length - 1} onClick={() => moveLayoutItem(item, 1)} aria-label={t("Move down")} className="grid size-7 place-items-center rounded-md hover:bg-white/10 disabled:opacity-25"><ArrowDown className="size-3.5" /></button></div></div>)}</div>
        <p className="mt-3 text-[10px] leading-relaxed text-white/40">{t("Your layout preferences are saved on this device.")}</p>
      </section>}
      {!isOnline && phase !== "idle" && <div role="status" className="absolute bottom-3 left-1/2 z-[80] -translate-x-1/2 rounded-full border border-amber-200/20 bg-black/70 px-3 py-1.5 text-[10px] text-amber-100/90 shadow-lg backdrop-blur-xl">{t("Connection lost — your timer continues locally and will resync when online.")}</div>}
      {shortcutsOpen && <div role="dialog" aria-label={t("Keyboard shortcuts")} className="absolute end-3 top-16 z-[10010] w-[min(90vw,300px)] rounded-[22px] border border-white/20 bg-[#101622]/75 p-4 text-xs text-white shadow-[0_24px_72px_rgba(0,0,0,.42)] ring-1 ring-white/10 backdrop-blur-3xl transition duration-200 ease-out motion-reduce:transition-none"><div className="mb-2 flex items-center justify-between"><p className="font-semibold">{t("Keyboard shortcuts")}</p><button type="button" onClick={() => setShortcutsOpen(false)} aria-label={t("Close")}><X className="size-4" /></button></div><ul className="space-y-2"><li className="flex justify-between"><kbd className="kbd">Space</kbd>{t("Start / pause")}</li><li className="flex justify-between"><kbd className="kbd">F</kbd>{t("Immersive mode")}</li><li className="flex justify-between"><kbd className="kbd">S</kbd>{t("Skip phase")}</li><li className="flex justify-between"><kbd className="kbd">E</kbd>{t("End session and exit")}</li><li className="flex justify-between"><kbd className="kbd">Esc</kbd>{t("Exit immersive mode")}</li></ul></div>}
      <div data-session-kind={sessionKind} className="relative z-40 flex h-full w-full flex-col items-center justify-start overflow-y-auto px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-28 transition-[padding,opacity] duration-500 ease-out sm:justify-center sm:px-8 sm:pt-24" onClick={(event) => { if (event.target === event.currentTarget) closeFocusOverlays(); }}>
        <div className="flex w-full max-w-4xl flex-col items-center" onClick={(event) => { const target = event.target; if (!(target instanceof Element) || !target.closest('[role="dialog"], [data-focus-overlay-safe]')) closeFocusOverlays(); }}>
          {layoutOrder.map((item) => {
            if (item === "timer") return showTimer ? <div key="timer" className="w-full transition-all duration-500 ease-out">{timer}</div> : null;
            if (!showMusic) return null;
            const renderYouTubeCard = (p: YouTubePlayerCardPayload) => (
              <StyledMusicPlayer provider="youtube" title={p.title} artist={p.artist} artwork={p.artwork} playing={p.playing} hasTrack={p.hasTrack}
                positionMs={p.currentTime * 1000} durationMs={p.duration * 1000} onToggle={p.onToggle} onPrevious={p.onPrevious} onNext={p.onNext}
                onSeek={(positionMs) => p.onSeek(positionMs / 1000)}
                trailing={<button type="button" className="mpl-btn h-8 gap-1.5 px-3 text-[11px] font-medium" onClick={p.onShowVideo}>
                  <span className="text-xs">▶</span>{p.videoOpen ? (lang === "ar" ? "تكبير الفيديو" : "Expand video") : (lang === "ar" ? "عرض الفيديو" : "Show video")}
                </button>}
              />
            );
            const renderAudiusCard = (p: AudiusPlayerCardPayload) => (
              <StyledMusicPlayer provider="audius" title={p.title} artist={p.artist} artwork={p.artwork} playing={p.playing} hasTrack={p.hasTrack}
                positionMs={p.currentTime * 1000} durationMs={p.duration * 1000} onToggle={p.onToggle} onPrevious={p.onPrevious} onNext={p.onNext}
                onSeek={(positionMs) => p.onSeek(positionMs / 1000)}
              />
            );
            return (
              <div key="music" className="mt-4 flex w-full justify-center px-2 transition-all duration-500 ease-out sm:mt-5">
                <div className="w-full min-w-0 max-w-[min(92vw,360px)] space-y-2 sm:max-w-[440px] md:max-w-[480px] xl:max-w-[520px]">
                  {focusMusicProvider === "youtube" && <YouTubeMusicPlayer compact responsive searchPlacement="viewport" searchOpen={musicSearchOpen} mixerOpen={mixerOpen} focusProvider="youtube" onFocusProviderChange={selectFocusMusicProvider} onCloseSearch={() => setMusicSearchOpen(false)} onCloseMixer={() => setMixerOpen(false)} renderPlayerCard={renderYouTubeCard} />}
                  {focusMusicProvider === "audius" && <AudiusPlayer compact responsive searchPlacement="viewport" searchOpen={musicSearchOpen} mixerOpen={mixerOpen} focusProvider="audius" onFocusProviderChange={selectFocusMusicProvider} onCloseSearch={() => setMusicSearchOpen(false)} onCloseMixer={() => setMixerOpen(false)} renderPlayerCard={renderAudiusCard} />}
                  {(focusMusicProvider === "spotify" || focusMusicProvider === "detection") && <NowPlayingWidget source={focusMusicProvider} />}
                </div>
              </div>
            );
          })}

        </div>
      </div>
      {showMusic && (focusMusicProvider === "youtube" || focusMusicProvider === "audius") && <button type="button" data-focus-mixer-trigger onClick={() => setMixerOpen((value) => !value)} aria-label={t("Music volume mixer")} aria-expanded={mixerOpen} className="fixed bottom-[calc(env(safe-area-inset-bottom)+1rem)] right-[max(1rem,env(safe-area-inset-right))] z-[140] grid size-12 place-items-center rounded-full border border-white/20 bg-[#101622]/90 text-white shadow-[0_12px_36px_rgba(0,0,0,.42)] backdrop-blur-2xl transition hover:scale-105 hover:bg-white/15 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"><Volume2 className="size-5" /></button>}
    </main>
  );

  return (
    <div className="focus-zone-surface relative isolate mx-auto flex min-h-[calc(100dvh-8rem)] w-full max-w-5xl flex-col items-center justify-center overflow-hidden rounded-[2rem] px-3 py-6 sm:px-6" style={focusPageStyle}>
      {backgroundVideo && !prefs.theme.reducedMotion && !videoWallpaperFailed ? <video src={backgroundVideo} autoPlay muted loop playsInline preload="metadata" aria-hidden className="absolute inset-0 z-0 h-full w-full object-cover object-center" onError={() => setVideoWallpaperFailed(true)} /> : backgroundImage ? <img src={backgroundImage} alt="" aria-hidden className="absolute inset-0 z-0 h-full w-full object-cover object-center" /> : null}
      {(backgroundVideo || backgroundImage) && <div className="absolute inset-0 z-[1] bg-black" style={{ backgroundColor: `rgba(0,0,0,${backgroundOverlay / 100})`, backgroundImage: `linear-gradient(145deg, rgba(${focusAccentRgb}, .08), transparent 58%)`, backdropFilter: `blur(${Math.round(backgroundOverlay / 10)}px)` }} aria-hidden />}
      <div className="relative z-10 flex w-full flex-col items-center">
      <section className="w-full max-w-2xl rounded-[2rem] border border-line bg-card/55 p-5 shadow-xl backdrop-blur-2xl sm:p-8">
        <div className="mb-5 flex items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-[.2em] text-muted">{t("Focus Room")}</p><p className="mt-1 text-sm text-faint">{t("Deep work, one session at a time.")}</p></div><div className="flex items-center gap-2">{showBackgrounds && <Button variant="ghost" className="h-11 gap-2 rounded-2xl border border-line bg-card/70 px-3" onClick={() => setBackgroundsOpen(true)} aria-label={t("Focus Zone backgrounds")}><Image className="size-4" /><span className="hidden text-xs sm:inline">{t("Backgrounds")}</span></Button>}<Button variant="ghost" size="icon" className="size-11 rounded-2xl border border-line bg-card/70" onClick={toggleZen} aria-label={t("Fullscreen focus mode")}><Maximize2 className="size-5" /></Button></div></div>
        {timer}
      </section>
      {backgroundsOpen && <div className="fixed inset-0 z-[10010] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setBackgroundsOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-label={t("Focus Zone backgrounds")} className="flex max-h-[min(90dvh,900px)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#101622]/98 text-white shadow-2xl">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5"><div><h2 className="text-sm font-semibold">{t("Focus Zone backgrounds")}</h2><p className="mt-1 text-[10px] text-white/45">{t("Choose still images, shared SVG or MP4 scenes, or upload your own local image and video.")}</p></div><button type="button" onClick={() => setBackgroundsOpen(false)} aria-label={t("Close")} className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 text-white/65 transition hover:bg-white/10 hover:text-white"><X className="size-4" /></button></header>
          <div className="min-h-0 space-y-4 overflow-y-auto p-4 sm:p-5"><section className="rounded-2xl border border-white/10 bg-white/[.035] p-3 sm:p-4"><div className="mb-2 flex items-center justify-between gap-3"><label htmlFor="focus-background-overlay-inline" className="text-xs font-medium text-white/80">{t("Background transparency & blur")}</label><span className="text-xs tabular-nums text-white/60">{backgroundOverlay}%</span></div><input id="focus-background-overlay-inline" type="range" min={0} max={80} step={2} value={backgroundOverlay} onChange={(event) => setBackgroundOverlay(Number(event.target.value))} className="w-full accent-white" /><p className="mt-1 text-[10px] text-white/40">{t("Controls the dim layer and blur over your selected Focus background.")}</p></section>
            <FocusWallpaperPicker selectedId={selectedWallpaperId} uploaded={hasUploadedWallpaper} uploadedVideo={hasUploadedVideo} onSelect={handleWallpaperSelect} onUpload={handleUploadedWallpaper} onUploadVideo={handleUploadedVideo} onRemove={handleRemoveUploadedWallpaper} t={t} />
            {backgroundImage && <div className="overflow-hidden rounded-xl border border-white/10"><p className="border-b border-white/10 px-3 py-2 text-[10px] text-white/55">{t("Selected focus background preview")}</p><img src={backgroundImage} alt={t("Selected focus background preview")} className="max-h-52 w-full object-cover" /></div>}
            {backgroundVideo && <div className="overflow-hidden rounded-xl border border-white/10"><p className="border-b border-white/10 px-3 py-2 text-[10px] text-white/55">{t("Selected focus background preview")}</p><video src={backgroundVideo} muted loop playsInline controls className="max-h-52 w-full object-cover" /></div>}
          </div>
        </section>
      </div>}
      <div className="mt-8 grid w-full max-w-2xl grid-cols-3 gap-3 text-center">{[["Today", minutesLabel(data?.todayMinutes ?? 0)],["This week",minutesLabel(data?.weekMinutes ?? 0)],["Sessions",String(data?.totalSessions ?? 0)]].map(([label,value])=><div key={label} className="rounded-2xl border border-line bg-card/45 p-3 backdrop-blur-xl"><p className="text-lg font-semibold tabular-nums">{value}</p><p className="text-xs text-faint">{t(label)}</p></div>)}</div>
      <div className="mt-6 w-full max-w-2xl"><h2 className="mb-3 text-sm font-medium text-muted">{t("Session history")}</h2>{!data?.sessions.length?<EmptyState icon={<Play className="size-5" />} title={t("No sessions yet")} text={t("Finish your first session and it will be recorded here.")}/>:<Card pad={false}><ul className="divide-y divide-[var(--border)]">{data.sessions.map(s=><li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm"><span className="min-w-0"><span className="block truncate">{t(MODES.find(m=>m.value===s.mode)?.label??s.mode)}</span><span className="text-xs text-faint">{new Date(s.startedAt).toLocaleString(lang==="ar"?"ar-EG":"en",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</span></span><span className="flex items-center gap-2"><Badge tone={s.status==="completed"?"green":undefined}>{t(s.status==="completed"?"Completed":"Ended early")}</Badge><span className="tabular-nums text-muted">{Math.round(s.actualSeconds/60)}m</span></span></li>)}</ul></Card>}</div>
      </div>
    </div>
  );
}
