"use client";
/* eslint-disable @next/next/no-img-element */
import { ArrowDown, ArrowUp, Eye, EyeOff, Keyboard, ListTodo, Maximize2, Minimize2, Palette, Pause, Play, Plus, RotateCcw, Search, Settings2, SlidersHorizontal, Square, Video, X } from "lucide-react";
import type { CSSProperties } from "react";
import { FOCUS_THEME_PRESETS } from "@/lib/focus-theme";
import { BREAK_PRESETS, FOCUS_PRESETS, MAX_SESSION_MINUTES, MAX_SESSION_SECONDS, MODES, TIMER_STYLES, formatFocusTimer, type FocusWallpaper, type Mode, type SessionKind, type TimerStyle } from "@/lib/focus";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/providers";
import { type Task } from "@/components/task-form";
import { Badge, Button, Card, EmptyState, Field, cn, useUI } from "@/components/ui";
import { api, minutesLabel, useFetch } from "@/lib/client";
import { YouTubeMusicPlayer } from "@/components/youtube-music";
import { AudiusPlayer } from "@/components/audius";
import { FocusWallpaperPicker } from "@/components/focus-wallpaper-picker";
import { FocusTimerDisplay, FocusTimerStylePreview } from "@/components/focus-timer-display";
import { getSavedWallpaperSelection, loadSavedWallpaper, migrateLegacyBrowserWallpaper, saveWallpaperSelection, storeUploadedWallpaper, storeUploadedVideo, type FocusWallpaperSelection } from "@/lib/focus-wallpapers";

type Session = { id: string; mode: string; plannedSeconds: number; actualSeconds: number; status: string; startedAt: string; lastResumedAt?: string | null; pausedAt?: string | null; taskId?: string | null; taskTitle?: string | null };
type FocusData = { todayMinutes: number; weekMinutes: number; totalSessions: number; sessions: Session[]; running: (Session & { serverNow: number }) | null; tasks: { id: string; title: string; priority: Task["priority"] }[] };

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
  const [taskId, setTaskId] = useState("");
  useEffect(() => { const requestedTask = new URLSearchParams(window.location.search).get("task"); if (requestedTask) setTaskId(requestedTask); }, []);
  const [phase, setPhase] = useState<"idle" | "running" | "paused">("idle");
  const [remaining, setRemaining] = useState(25 * 60);
  const [sid, setSid] = useState<string | null>(null);
  const [planned, setPlanned] = useState(25 * 60);
  const [zen, setZen] = useState(false);
  const [studyTaskOpen, setStudyTaskOpen] = useState(true);
  const [taskPosition, setTaskPosition] = useState<"top-center" | "top-left" | "top-right" | "bottom-center">("top-center");
  const [studyTaskDraft, setStudyTaskDraft] = useState("");
  const [studyTaskEditDraft, setStudyTaskEditDraft] = useState("");
  const [editingStudyTask, setEditingStudyTask] = useState(false);
  const [studyTaskBusy, setStudyTaskBusy] = useState(false);
  const [ultraFocus, setUltraFocus] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showMusic, setShowMusic] = useState(true);
  const [showTimer, setShowTimer] = useState(true);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [layoutOrder, setLayoutOrder] = useState<("timer" | "music")[]>(["timer", "music"]);
  const [layoutReady, setLayoutReady] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [backgroundOpen, setBackgroundOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [musicSearchOpen, setMusicSearchOpen] = useState(false);
  const [mixerOpen, setMixerOpen] = useState(false);
  const [focusMusicProvider, setFocusMusicProvider] = useState<"youtube" | "audius">(prefs.dashboard.musicSource === "audius" ? "audius" : "youtube");
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [backgroundVideo, setBackgroundVideo] = useState<string | null>(null);
  const [selectedWallpaperId, setSelectedWallpaperId] = useState<FocusWallpaperSelection>(null);
  const [hasUploadedWallpaper, setHasUploadedWallpaper] = useState(false);
  const [hasUploadedVideo, setHasUploadedVideo] = useState(false);
  const [videoWallpaperFailed, setVideoWallpaperFailed] = useState(false);
  const [backgroundScene, setBackgroundScene] = useState<FocusWallpaper>("none");
  const [backgroundOverlay, setBackgroundOverlay] = useState(prefs.focus.overlay);
  const focusOverlaysOpen = themeOpen || backgroundOpen || musicSearchOpen || mixerOpen || shortcutsOpen || layoutOpen;
  const [timerStyle, setTimerStyle] = useState<TimerStyle>(prefs.focus.timerStyle);
  const focusTheme = FOCUS_THEME_PRESETS.find((item) => item.id === prefs.focus.themePreset) ?? FOCUS_THEME_PRESETS[0];
  const focusAccentRgb = [1, 3, 5].map((offset) => Number.parseInt(focusTheme.accent.slice(offset, offset + 2), 16)).join(", ");
  const focusThemeStyle = { "--accent": focusTheme.accent, "--accent-rgb": focusAccentRgb, "--on-accent": "#ffffff", backgroundColor: focusTheme.d.bg } as CSSProperties;
  const focusPageStyle = focusThemeStyle;
  useEffect(() => { setBackgroundScene("none"); setTimerStyle(prefs.focus.timerStyle); setBackgroundOverlay(prefs.focus.overlay); }, [prefs.focus.background, prefs.focus.timerStyle, prefs.focus.overlay]);
  const [imageMessage, setImageMessage] = useState("");
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("oss.focus.zone.layout.v1");
      if (raw) {
        const saved = JSON.parse(raw) as { showTask?: boolean; showControls?: boolean; showMusic?: boolean; showTimer?: boolean; taskPosition?: "top-center" | "top-left" | "top-right" | "bottom-center"; order?: ("timer" | "music")[] };
        if (typeof saved.showTask === "boolean") setStudyTaskOpen(saved.showTask);
        if (["top-center", "top-left", "top-right", "bottom-center"].includes(saved.taskPosition ?? "")) setTaskPosition(saved.taskPosition!);
        if (typeof saved.showControls === "boolean") setShowControls(saved.showControls);
        if (typeof saved.showMusic === "boolean") setShowMusic(saved.showMusic);
        if (typeof saved.showTimer === "boolean") setShowTimer(saved.showTimer);
        if (Array.isArray(saved.order) && saved.order.length === 2 && saved.order.every((item) => item === "timer" || item === "music") && new Set(saved.order).size === 2) setLayoutOrder(saved.order);
      }
    } catch { /* Keep safe defaults when local preferences are unavailable. */ }
    setLayoutReady(true);
  }, []);
  useEffect(() => {
    if (!layoutReady) return;
    try { window.localStorage.setItem("oss.focus.zone.layout.v1", JSON.stringify({ showTask: studyTaskOpen, showControls, showMusic, showTimer, taskPosition, order: layoutOrder })); }
    catch { /* The Focus Zone remains usable when storage is blocked. */ }
  }, [layoutReady, studyTaskOpen, showControls, showMusic, showTimer, taskPosition, layoutOrder]);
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
  async function createStudyTask() {
    const title = studyTaskDraft.trim(); if (!title || studyTaskBusy) return;
    setStudyTaskBusy(true);
    try {
      const result = await run(() => api<{ task: { id: string } }>("/api/tasks", { body: { title, description: "", category: "Learning", priority: "medium", status: "todo", dueDate: null, dueTime: null, reminderMinutes: null, tags: ["study"], recurrence: "none", goalId: null, milestoneId: null } }));
      if (result?.task) { if (phase === "idle") setTaskId(result.task.id); setStudyTaskDraft(""); reload(); }
    } finally { setStudyTaskBusy(false); }
  }
  async function saveStudyTaskTitle() {
    const selected = data?.tasks.find((item) => item.id === taskId), title = studyTaskEditDraft.trim();
    if (!selected || !title || studyTaskBusy) return;
    setStudyTaskBusy(true);
    try { const result = await run(() => api(`/api/tasks/${selected.id}`, { method: "PATCH", body: { title } })); if (result) { setEditingStudyTask(false); reload(); } }
    finally { setStudyTaskBusy(false); }
  }
  async function archiveStudyTask() {
    const selected = data?.tasks.find((item) => item.id === taskId); if (!selected || studyTaskBusy) return;
    setStudyTaskBusy(true);
    try { const result = await run(() => api(`/api/tasks/${selected.id}`, { method: "PATCH", body: { status: "archived" } })); if (result) { setTaskId(""); setEditingStudyTask(false); reload(); } }
    finally { setStudyTaskBusy(false); }
  }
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
    let restoredAsUploadedImage = false;
    const localSelection = getSavedWallpaperSelection();
    const selection = localSelection ?? "none";
    setSelectedWallpaperId(selection);
    setHasUploadedWallpaper(false);
    setHasUploadedVideo(false);
    restoredAsUploadedImage = selection === "uploaded";
    setBackgroundScene("none");
    void loadSavedWallpaper(selection).then(async (url) => {
      if (cancelled) {
        if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
        return;
      }
      if (!url && localSelection === null) {
        // First recover the old browser-local object URL while it is still valid.
        // The legacy key is removed only after a successful IndexedDB write.
        url = await migrateLegacyBrowserWallpaper();
        if (url) {
          restoredAsUploadedImage = true;
          setSelectedWallpaperId("uploaded");
          setHasUploadedWallpaper(true);
        } else {
          // Then migrate an older account-stored upload if one exists.
          const legacyResponse = await fetch("/api/me/focus-background", { cache: "no-store" }).catch(() => null);
          if (legacyResponse?.ok) {
            const blob = await legacyResponse.blob();
            const file = new File([blob], "focus-background", { type: blob.type || "image/jpeg" });
            url = await storeUploadedWallpaper(file);
            restoredAsUploadedImage = true;
            setSelectedWallpaperId("uploaded");
            setHasUploadedWallpaper(true);
          }
        }
      }
      restoredUrl = url;
      if (url) {
        const isCommunityVideo = selection.startsWith("community:") && /\.mp4$/i.test(selection.slice("community:".length));
        if (selection === "uploaded-video" || isCommunityVideo) {
          setBackgroundVideo(url);
          setBackgroundImage(null);
          setHasUploadedVideo(selection === "uploaded-video");
        } else {
          setBackgroundImage(url);
          setBackgroundVideo(null);
          setHasUploadedWallpaper(restoredAsUploadedImage);
        }
        setBackgroundScene("none");
      } else if (selection === "uploaded" || selection === "uploaded-video" || selection.startsWith("community:")) {
        // Do not leave a dead selection pointing to a blob that no longer exists.
        setSelectedWallpaperId("none");
        try { saveWallpaperSelection("none"); } catch { /* keep the Focus screen usable when storage is blocked */ }
      }
    }).catch(() => {
      if (!cancelled) setImageMessage("Could not restore the locally saved wallpaper. Check this browser's storage permissions.");
    });
    return () => {
      cancelled = true;
      if (restoredUrl?.startsWith("blob:")) URL.revokeObjectURL(restoredUrl);
    };
  }, []);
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
    setTaskId(r.taskId ?? "");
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

  useEffect(() => { const h = setTimeout(() => { if (backgroundOverlay !== prefs.focus.overlay) savePrefs({ focus: { ...prefs.focus, overlay: backgroundOverlay } }).catch(() => {}); }, 500); return () => clearTimeout(h); }, [backgroundOverlay]); // eslint-disable-line react-hooks/exhaustive-deps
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

  function handleWallpaperSelect(id: FocusWallpaperSelection, url: string | null) {
    const isCommunityVideo = typeof id === "string" && id.startsWith("community:") && /\.mp4$/i.test(id.slice("community:".length));
    const nextBackground: FocusWallpaper = "none";
    setSelectedWallpaperId(id);
    setHasUploadedWallpaper(false);
    setHasUploadedVideo(false);
    setBackgroundImage(isCommunityVideo ? null : url);
    setBackgroundVideo(isCommunityVideo ? url : null);
    setBackgroundScene(nextBackground);
    setVideoWallpaperFailed(false);
    void savePrefs({ focus: { ...prefs.focus, background: nextBackground, timerStyle, overlay: backgroundOverlay } }).catch(() => {
      setImageMessage(t("Could not save the wallpaper selection. Please try again."));
    });
  }

  function handleUploadedWallpaper(url: string) {
    setSelectedWallpaperId("uploaded");
    setHasUploadedWallpaper(true);
    setHasUploadedVideo(false);
    setBackgroundImage(url);
    setBackgroundVideo(null);
    setBackgroundScene("none");
    setVideoWallpaperFailed(false);
    void savePrefs({ focus: { ...prefs.focus, background: "none", timerStyle, overlay: backgroundOverlay } }).catch(() => {
      setImageMessage(t("Could not save the wallpaper selection. Please try again."));
    });
  }

  function handleUploadedVideo(url: string) {
    setSelectedWallpaperId("uploaded-video");
    setHasUploadedWallpaper(false);
    setHasUploadedVideo(true);
    setBackgroundImage(null);
    setBackgroundVideo(url);
    setBackgroundScene("none");
    setVideoWallpaperFailed(false);
    void savePrefs({ focus: { ...prefs.focus, background: "none", timerStyle, overlay: backgroundOverlay } }).catch(() => {
      setImageMessage(t("Could not save the wallpaper selection. Please try again."));
    });
  }

  function handleRemoveUploadedWallpaper(kind: "image" | "video") {
    setSelectedWallpaperId("none");
    setHasUploadedWallpaper(false);
    setHasUploadedVideo(false);
    if (kind === "video") setBackgroundVideo(null);
    else setBackgroundImage(null);
    setBackgroundScene("none");
    setVideoWallpaperFailed(false);
    void savePrefs({ focus: { ...prefs.focus, background: "none", timerStyle, overlay: backgroundOverlay } }).catch(() => {});
  }

  async function selectTimerStyle(style: TimerStyle) {
    setTimerStyle(style);
    try {
      await savePrefs({ focus: { ...prefs.focus, background: backgroundScene, timerStyle: style, overlay: backgroundOverlay } });
    } catch {
      setImageMessage(t("Could not save the timer style. Please try again."));
    }
  }

  function closeFocusOverlays() {
    setThemeOpen(false);
    setBackgroundOpen(false);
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
      const r = await run(() => api<{ session: Session }>("/api/focus", { body: { mode, minutes: sessionMinutes, taskId: taskId || null } }));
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
      const r = await run(() => api<{ session: Session }>("/api/focus", { body: { mode: breakMode, minutes: breakMinutes, taskId: null } }));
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
  const task = data?.tasks.find((t) => t.id === taskId);
  const timerText = formatFocusTimer(remaining);
  const timer = (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="w-full max-w-[380px]">
        <FocusTimerDisplay
          style={timerStyle}
          time={timerText}
          label={t(MODES.find((m) => m.value === mode)?.label ?? "Focus")}
          taskLabel={task?.title ?? (phase === "idle" ? t("Ready when you are") : t("Stay with it"))}
          percent={pct}
          phase={phase}
          reducedMotion={prefs.theme.reducedMotion}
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
      {backgroundVideo && !prefs.theme.reducedMotion && !videoWallpaperFailed ? <video src={backgroundVideo} autoPlay muted loop playsInline preload="metadata" aria-hidden className="absolute inset-0 h-full w-full object-cover object-center" onError={() => setVideoWallpaperFailed(true)} /> : backgroundImage ? <img src={backgroundImage} alt="" className="absolute inset-0 h-full w-full object-cover object-center" aria-hidden /> : <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#1b2638_0%,#080d17_55%,#030509_100%)]" />}
      <div className="absolute inset-0 z-[1] bg-black" style={{ backgroundColor: `rgba(0,0,0,${backgroundOverlay / 100})`, backdropFilter: `blur(${Math.round(backgroundOverlay / 10)}px)` }} aria-hidden />
      {focusOverlaysOpen && <button type="button" aria-label={t("Close open panel")} onClick={closeFocusOverlays} className="absolute inset-0 z-30 cursor-default bg-transparent" />}
      <div className="absolute inset-x-0 top-0 z-50 flex items-center justify-between gap-2 p-2 pt-[max(.5rem,env(safe-area-inset-top))] sm:p-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="hidden rounded-full border border-white/15 bg-black/25 px-3 py-1.5 text-[10px] font-semibold text-white/75 backdrop-blur-xl sm:inline-flex">{ultraFocus ? t("Ultra Focus") : t("Focus Zone")}</span>
          {ultraFocus && <button type="button" onClick={() => { setUltraFocus(false); setShowControls(true); }} className="grid size-9 place-items-center rounded-xl border border-white/20 bg-black/35 text-white backdrop-blur-xl" aria-label={t("Show focus controls")}><Eye className="size-4" /></button>}
        </div>
        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
        {!ultraFocus && <>
        <div className="relative">
          <button type="button" onClick={() => { setThemeOpen(v => !v); setBackgroundOpen(false); setMusicSearchOpen(false); setMixerOpen(false); setShortcutsOpen(false); }} aria-label={t("Focus settings")} aria-expanded={themeOpen} className="grid size-8 sm:size-9 place-items-center rounded-lg sm:rounded-xl border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15"><Palette className="size-4" /></button>
          {themeOpen && <div role="dialog" aria-label={t("Focus Zone appearance")} className="absolute end-0 top-[calc(100%+10px)] max-h-[min(78dvh,620px)] w-[min(92vw,350px)] overflow-y-auto rounded-3xl border border-white/15 bg-[#101622]/95 p-3.5 text-white shadow-2xl backdrop-blur-3xl">
            <div className="mb-3 flex items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">{t("Focus Zone appearance")}</h2><p className="mt-1 max-w-[250px] text-[10px] leading-relaxed text-white/45">{t("These settings only affect Focus Zone.")}</p></div><button type="button" onClick={() => setThemeOpen(false)} aria-label={t("Close")} className="rounded-xl p-2 text-white/65 hover:bg-white/10"><X className="size-4" /></button></div>
            <section aria-label={t("Color theme")}><p className="mb-2 text-[11px] font-semibold text-white/65">{t("Color theme")}</p><div className="grid grid-cols-3 gap-2">{FOCUS_THEME_PRESETS.map(item => <button key={item.id} type="button" onClick={() => void savePrefs({ focus: { ...prefs.focus, themePreset: item.id } })} aria-pressed={prefs.focus.themePreset === item.id} className={cn("flex min-h-11 items-center gap-2 rounded-xl border px-2 py-2 text-[10px]", prefs.focus.themePreset === item.id ? "border-white/70 bg-white/15 text-white" : "border-white/10 bg-white/5 text-white/65")}><span className="size-3 shrink-0 rounded-full ring-2 ring-white/15" style={{ background: item.accent }} />{t(item.name)}</button>)}</div></section>
            <section className="mt-4 border-t border-white/10 pt-3" aria-label={t("Timer style")}><p className="mb-2 text-[11px] font-semibold text-white/65">{t("Timer style")}</p><div className="grid max-h-[min(48dvh,420px)] grid-cols-2 gap-2 overflow-y-auto overscroll-contain pe-1 sm:max-h-[min(52dvh,480px)]">{TIMER_STYLES.map((item) => <button key={item.value} type="button" onClick={() => void selectTimerStyle(item.value)} aria-pressed={timerStyle === item.value} className={cn("flex min-h-[86px] min-w-0 flex-col items-center justify-center gap-2 rounded-xl border px-2 py-2.5 text-[10px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80", timerStyle === item.value ? "border-white/70 bg-white/15 text-white shadow-[0_0_0_1px_rgba(255,255,255,.16)]" : "border-white/10 bg-white/5 text-white/65 hover:border-white/25 hover:bg-white/10")}><FocusTimerStylePreview style={item.value} /><span className="w-full truncate text-center leading-tight">{t(item.label)}</span></button>)}</div></section>
            <details className="mt-4 border-t border-white/10 pt-3"><summary className="cursor-pointer list-none text-[11px] font-semibold text-white/65">{t("Session options")}</summary><label className="mt-3 block text-xs text-white/65">{t("Focus on a task (optional)")}
              <select className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white" value={taskId} onChange={(e) => setTaskId(e.target.value)} disabled={phase !== "idle"}><option value="">{t("No task — general focus")}</option>{data?.tasks.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select>
            </label></details>
          </div>}
        </div>
        <button type="button" onClick={() => { setMusicSearchOpen(v => !v); setThemeOpen(false); setBackgroundOpen(false); setMixerOpen(false); setShortcutsOpen(false); }} aria-label={t("Search music")} aria-expanded={musicSearchOpen} className="grid size-8 sm:size-9 place-items-center rounded-lg sm:rounded-xl border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15"><Search className="size-4" /></button>
        <div className="relative">
          <button type="button" onClick={() => { setBackgroundOpen(v => !v); setThemeOpen(false); setMusicSearchOpen(false); setMixerOpen(false); setShortcutsOpen(false); }} aria-label={t("Focus background")} aria-expanded={backgroundOpen} className="grid size-8 sm:size-9 place-items-center rounded-lg sm:rounded-xl border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15"><Video className="size-4" /></button>
          {backgroundOpen && <div role="dialog" aria-label={t("Focus background")} className="absolute end-0 top-[calc(100%+10px)] max-h-[min(78dvh,650px)] w-[min(92vw,370px)] overflow-y-auto rounded-3xl border border-white/15 bg-[#101622]/92 p-3 text-white shadow-2xl backdrop-blur-3xl">
            <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">{t("Focus background")}</h2><button type="button" onClick={() => setBackgroundOpen(false)} aria-label={t("Close")} className="rounded-xl p-2 text-white/65 hover:bg-white/10"><X className="size-4" /></button></div>
            <section className="mb-3 rounded-xl border border-white/10 bg-white/[.04] p-3"><div className="mb-2 flex items-center justify-between gap-2"><p className="text-[11px] font-semibold text-white/75">{t("Background transparency & blur")}</p><span className="text-[10px] tabular-nums text-white/50">{backgroundOverlay}%</span></div><input type="range" min={0} max={80} step={2} value={backgroundOverlay} onChange={(event) => setBackgroundOverlay(Number(event.target.value))} className="w-full accent-white" aria-label={t("Background transparency and blur")} /><div className="mt-1 flex justify-between text-[9px] text-white/35"><span>{t("Clear")}</span><span>{t("Soft blur")}</span><span>{t("More dim")}</span></div></section>
            <FocusWallpaperPicker selectedId={selectedWallpaperId} uploaded={hasUploadedWallpaper} uploadedVideo={hasUploadedVideo} onSelect={handleWallpaperSelect} onUpload={handleUploadedWallpaper} onUploadVideo={handleUploadedVideo} onRemove={handleRemoveUploadedWallpaper} t={t} />
            {backgroundImage && <div className="mt-3 overflow-hidden rounded-xl border border-white/10"><img src={backgroundImage} alt={t("Selected focus background preview")} className="h-24 w-full object-cover" /></div>}
            {backgroundVideo && <div className="mt-3 overflow-hidden rounded-xl border border-white/10"><video src={backgroundVideo} muted loop playsInline className="h-24 w-full object-cover" /></div>}
            {imageMessage && <p role="status" aria-live="polite" className="mt-2 text-xs text-white/65">{imageMessage}</p>}
          </div>}
        </div>
        <button type="button" onClick={() => { setMixerOpen(v => !v); setThemeOpen(false); setBackgroundOpen(false); setMusicSearchOpen(false); setShortcutsOpen(false); }} aria-label={t("Music mixer")} aria-expanded={mixerOpen} className="grid size-8 sm:size-9 place-items-center rounded-lg sm:rounded-xl border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15"><SlidersHorizontal className="size-4" /></button>
        <button type="button" onClick={() => { setShortcutsOpen(v => !v); setThemeOpen(false); setBackgroundOpen(false); setMusicSearchOpen(false); setMixerOpen(false); }} aria-label={t("Keyboard shortcuts")} aria-expanded={shortcutsOpen} className="hidden xl:grid size-9 sm:size-10 place-items-center rounded-xl sm:rounded-2xl border border-white/15 bg-black/25 text-white shadow-lg backdrop-blur-2xl transition hover:bg-white/15"><Keyboard className="size-5" /></button>
        {!ultraFocus && <button type="button" onClick={() => setStudyTaskOpen((value) => !value)} aria-label={t("Study task")} aria-expanded={studyTaskOpen} className="grid size-8 place-items-center rounded-lg border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15 sm:size-9"><ListTodo className="size-4" /></button>}
        {!ultraFocus && <button type="button" onClick={() => { setLayoutOpen((value) => !value); setThemeOpen(false); setBackgroundOpen(false); setMusicSearchOpen(false); setMixerOpen(false); setShortcutsOpen(false); }} aria-label={t("Arrange focus layout")} aria-expanded={layoutOpen} className="grid size-8 place-items-center rounded-lg border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15 sm:size-9"><Settings2 className="size-4" /></button>}
        <button type="button" onClick={() => { setUltraFocus(true); setLayoutOpen(false); closeFocusOverlays(); }} aria-label={t("Ultra Focus mode")} className="grid size-8 place-items-center rounded-lg border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15 sm:size-9"><EyeOff className="size-4" /></button>
        </>}
        <button type="button" onClick={() => void toggleZen()} aria-label={t("Exit fullscreen focus")} className="grid size-8 sm:size-9 place-items-center rounded-lg sm:rounded-xl border border-white/15 bg-black/25 text-white/90 shadow backdrop-blur-2xl transition hover:bg-white/15"><Minimize2 className="size-4" /></button>
        </div>
      </div>
      {studyTaskOpen && !ultraFocus && <section aria-label={t("Study task")} className={cn("focus-study-task-panel absolute z-[60] w-[min(92vw,420px)] rounded-2xl border border-white/20 bg-slate-950/55 p-3 text-white shadow-[0_18px_55px_rgba(0,0,0,.32)] backdrop-blur-2xl transition-all duration-300 sm:p-4", taskPosition === "top-center" && "left-1/2 top-[max(3.75rem,env(safe-area-inset-top))] -translate-x-1/2 sm:top-16", taskPosition === "top-left" && "left-3 top-[max(3.75rem,env(safe-area-inset-top))] sm:left-5 sm:top-16", taskPosition === "top-right" && "right-3 top-[max(3.75rem,env(safe-area-inset-top))] sm:right-5 sm:top-16", taskPosition === "bottom-center" && "bottom-[max(3.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2")}>
        <div className="mb-2 flex items-center justify-between gap-3"><div className="min-w-0"><p className="text-[11px] font-semibold tracking-wide text-white/90">{t("Study task")}</p><p className="text-[10px] text-white/45">{t("Keep one clear next step in view.")}</p></div><button type="button" onClick={() => setStudyTaskOpen(false)} aria-label={t("Hide study task")} className="grid size-8 shrink-0 place-items-center rounded-lg text-white/60 transition hover:bg-white/10 hover:text-white"><X className="size-4" /></button></div>
        <label className="sr-only" htmlFor="focus-study-task">{t("Current study task")}</label>
        <select id="focus-study-task" value={taskId} disabled={phase !== "idle"} onChange={(event) => { setTaskId(event.target.value); setEditingStudyTask(false); }} className="min-h-10 w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-white/40"><option value="">{t("Choose a study task")}</option>{data?.tasks.map((item) => <option key={item.id} value={item.id} className="bg-slate-900">{item.title}</option>)}</select>
        {taskId && data?.tasks.some((item) => item.id === taskId) && <div className="mt-2 flex flex-wrap items-center gap-2">{editingStudyTask ? <><input value={studyTaskEditDraft} onChange={(event) => setStudyTaskEditDraft(event.target.value)} maxLength={200} className="min-h-9 min-w-0 flex-1 rounded-lg border border-white/15 bg-black/30 px-3 text-xs text-white outline-none focus:border-white/40" aria-label={t("Edit study task title")} /><button type="button" disabled={studyTaskBusy || !studyTaskEditDraft.trim()} onClick={() => void saveStudyTaskTitle()} className="rounded-lg bg-white/15 px-3 py-2 text-[11px] disabled:opacity-40">{t("Save")}</button><button type="button" onClick={() => setEditingStudyTask(false)} className="rounded-lg px-2 py-2 text-[11px] text-white/60">{t("Cancel")}</button></> : <><button type="button" onClick={() => { const selected = data?.tasks.find((item) => item.id === taskId); setStudyTaskEditDraft(selected?.title ?? ""); setEditingStudyTask(true); }} className="rounded-lg border border-white/15 px-3 py-2 text-[11px] text-white/75 hover:bg-white/10">{t("Edit task")}</button><button type="button" disabled={studyTaskBusy} onClick={() => void archiveStudyTask()} className="rounded-lg px-3 py-2 text-[11px] text-rose-200/80 hover:bg-rose-400/10 disabled:opacity-40">{t("Archive task")}</button></>}</div>}
        <form className="mt-3 flex gap-2" onSubmit={(event) => { event.preventDefault(); void createStudyTask(); }}><input value={studyTaskDraft} onChange={(event) => setStudyTaskDraft(event.target.value)} maxLength={200} placeholder={t("Add a study task…")} className="min-h-10 min-w-0 flex-1 rounded-xl border border-white/15 bg-black/25 px-3 text-xs text-white placeholder:text-white/35 outline-none focus:border-white/40" aria-label={t("New study task")} /><button type="submit" disabled={studyTaskBusy || !studyTaskDraft.trim()} aria-label={t("Add study task")} className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15 text-white transition hover:bg-white/25 disabled:opacity-40"><Plus className="size-4" /></button></form>
      </section>}
      {layoutOpen && !ultraFocus && <section role="dialog" aria-label={t("Focus layout settings")} className="absolute end-3 top-14 z-[70] w-[min(90vw,310px)] rounded-2xl border border-white/15 bg-slate-950/90 p-3 text-white shadow-2xl backdrop-blur-3xl sm:end-4 sm:top-16">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-xs font-semibold">{t("Arrange your focus space")}</h2><button type="button" onClick={() => setLayoutOpen(false)} aria-label={t("Close")}><X className="size-4 text-white/60" /></button></div>
        <label className="mb-3 block text-[11px] text-white/65">{t("Study task position")}<select value={taskPosition} onChange={(event) => setTaskPosition(event.target.value as typeof taskPosition)} className="mt-1.5 min-h-9 w-full rounded-lg border border-white/15 bg-black/30 px-2 text-xs text-white"><option value="top-center">{t("Top center")}</option><option value="top-left">{t("Top left")}</option><option value="top-right">{t("Top right")}</option><option value="bottom-center">{t("Bottom center")}</option></select></label>
        <div className="space-y-2 text-xs">{([{ id: "timer", label: "Timer", visible: showTimer, set: setShowTimer }, { id: "task", label: "Study task", visible: studyTaskOpen, set: setStudyTaskOpen }, { id: "controls", label: "Session controls", visible: showControls, set: setShowControls }, { id: "music", label: "Music player", visible: showMusic, set: setShowMusic }] as const).map((item) => <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2"><span>{t(item.label)}</span><button type="button" onClick={() => item.set(!item.visible)} aria-label={t(item.visible ? "Hide element" : "Show element")} aria-pressed={item.visible} className="grid size-8 place-items-center rounded-lg hover:bg-white/10">{item.visible ? <Eye className="size-4" /> : <EyeOff className="size-4 text-white/45" />}</button></div>)}
          {layoutOrder.map((item, index) => <div key={item} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2"><span>{t(item === "timer" ? "Timer position" : "Music position")}</span><div className="flex gap-1"><button type="button" disabled={index === 0} onClick={() => moveLayoutItem(item, -1)} aria-label={t("Move up")} className="grid size-7 place-items-center rounded-md hover:bg-white/10 disabled:opacity-25"><ArrowUp className="size-3.5" /></button><button type="button" disabled={index === layoutOrder.length - 1} onClick={() => moveLayoutItem(item, 1)} aria-label={t("Move down")} className="grid size-7 place-items-center rounded-md hover:bg-white/10 disabled:opacity-25"><ArrowDown className="size-3.5" /></button></div></div>)}</div>
        <p className="mt-3 text-[10px] leading-relaxed text-white/40">{t("Your layout preferences are saved on this device.")}</p>
      </section>}
      {!isOnline && phase !== "idle" && <div role="status" className="absolute bottom-3 left-1/2 z-[80] -translate-x-1/2 rounded-full border border-amber-200/20 bg-black/70 px-3 py-1.5 text-[10px] text-amber-100/90 shadow-lg backdrop-blur-xl">{t("Connection lost — your timer continues locally and will resync when online.")}</div>}
      {shortcutsOpen && <div role="dialog" aria-label={t("Keyboard shortcuts")} className="absolute right-3 top-16 z-50 w-[min(90vw,300px)] rounded-2xl border border-white/15 bg-[#101622]/90 p-4 text-xs text-white shadow-2xl backdrop-blur-3xl"><div className="mb-2 flex items-center justify-between"><p className="font-semibold">{t("Keyboard shortcuts")}</p><button type="button" onClick={() => setShortcutsOpen(false)} aria-label={t("Close")}><X className="size-4" /></button></div><ul className="space-y-2"><li className="flex justify-between"><kbd className="kbd">Space</kbd>{t("Start / pause")}</li><li className="flex justify-between"><kbd className="kbd">F</kbd>{t("Immersive mode")}</li><li className="flex justify-between"><kbd className="kbd">S</kbd>{t("Skip phase")}</li><li className="flex justify-between"><kbd className="kbd">E</kbd>{t("End session and exit")}</li><li className="flex justify-between"><kbd className="kbd">Esc</kbd>{t("Exit immersive mode")}</li></ul></div>}
      <div data-session-kind={sessionKind} className="relative z-40 flex h-full w-full flex-col items-center justify-start overflow-y-auto px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-28 transition-[padding,opacity] duration-500 ease-out sm:justify-center sm:px-8 sm:pt-24" onClick={(event) => { if (event.target === event.currentTarget) closeFocusOverlays(); }}>
        <div className="flex w-full max-w-4xl flex-col items-center" onClick={(event) => { const target = event.target; if (!(target instanceof Element) || !target.closest('[role="dialog"], [data-focus-overlay-safe]')) closeFocusOverlays(); }}>
          {layoutOrder.map((item) => item === "timer" ? (showTimer ? <div key="timer" className="w-full transition-all duration-500 ease-out">{timer}</div> : null) : (showMusic ? <div key="music" className="mt-4 flex w-full justify-center px-2 transition-all duration-500 ease-out sm:mt-5"><div className="w-full max-w-[340px] space-y-2"><div className="flex items-center justify-center gap-1" role="group" aria-label={t("Focus music provider")} data-focus-overlay-safe><button type="button" onClick={() => setFocusMusicProvider("youtube")} aria-pressed={focusMusicProvider === "youtube"} className={cn("rounded-full border px-2.5 py-1 text-[10px] font-medium transition", focusMusicProvider === "youtube" ? "border-white/50 bg-white/15 text-white" : "border-white/10 bg-black/20 text-white/55 hover:bg-white/10")}>YouTube Music</button><button type="button" onClick={() => setFocusMusicProvider("audius")} aria-pressed={focusMusicProvider === "audius"} className={cn("rounded-full border px-2.5 py-1 text-[10px] font-medium transition", focusMusicProvider === "audius" ? "border-white/50 bg-white/15 text-white" : "border-white/10 bg-black/20 text-white/55 hover:bg-white/10")}>Audius</button></div>{focusMusicProvider === "youtube" ? <YouTubeMusicPlayer compact searchPlacement="viewport" searchOpen={musicSearchOpen} mixerOpen={mixerOpen} onCloseSearch={() => setMusicSearchOpen(false)} onCloseMixer={() => setMixerOpen(false)} /> : <AudiusPlayer compact searchPlacement="viewport" searchOpen={musicSearchOpen} mixerOpen={mixerOpen} onCloseSearch={() => setMusicSearchOpen(false)} onCloseMixer={() => setMixerOpen(false)} />}</div></div> : null))}

        </div>
      </div>
    </main>
  );

  return (
    <div className="focus-zone-surface relative isolate mx-auto flex min-h-[calc(100dvh-8rem)] w-full max-w-5xl flex-col items-center justify-center overflow-hidden rounded-[2rem] px-3 py-6 sm:px-6" style={focusPageStyle}>
      {backgroundVideo && !prefs.theme.reducedMotion && !videoWallpaperFailed ? <video src={backgroundVideo} autoPlay muted loop playsInline preload="metadata" aria-hidden className="absolute inset-0 z-0 h-full w-full object-cover object-center" onError={() => setVideoWallpaperFailed(true)} /> : backgroundImage ? <img src={backgroundImage} alt="" aria-hidden className="absolute inset-0 z-0 h-full w-full object-cover object-center" /> : null}
      {(backgroundVideo || backgroundImage) && <div className="absolute inset-0 z-[1] bg-black" style={{ backgroundColor: `rgba(0,0,0,${backgroundOverlay / 100})`, backdropFilter: `blur(${Math.round(backgroundOverlay / 10)}px)` }} aria-hidden />}
      <div className="relative z-10 flex w-full flex-col items-center">
      <section className="w-full max-w-2xl rounded-[2rem] border border-line bg-card/55 p-5 shadow-xl backdrop-blur-2xl sm:p-8">
        <div className="mb-5 flex items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-[.2em] text-muted">{t("Focus Room")}</p><p className="mt-1 text-sm text-faint">{task?.title ?? t("Deep work, one session at a time.")}</p></div><Button variant="ghost" size="icon" className="size-11 rounded-2xl border border-line bg-card/70" onClick={toggleZen} aria-label={t("Fullscreen focus mode")}><Maximize2 className="size-5" /></Button></div>
        {timer}
      </section>
      <div className="mt-8 grid w-full max-w-2xl grid-cols-3 gap-3 text-center">{[["Today", minutesLabel(data?.todayMinutes ?? 0)],["This week",minutesLabel(data?.weekMinutes ?? 0)],["Sessions",String(data?.totalSessions ?? 0)]].map(([label,value])=><div key={label} className="rounded-2xl border border-line bg-card/45 p-3 backdrop-blur-xl"><p className="text-lg font-semibold tabular-nums">{value}</p><p className="text-xs text-faint">{t(label)}</p></div>)}</div>
      <div className="mt-6 w-full max-w-2xl"><Field label={t("Focus on a task (optional)")}><select className="input" value={taskId} onChange={e=>setTaskId(e.target.value)} disabled={phase!=="idle"}><option value="">{t("No task — general focus")}</option>{data?.tasks.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></Field></div>
      <div className="mt-6 w-full max-w-2xl"><h2 className="mb-3 text-sm font-medium text-muted">{t("Session history")}</h2>{!data?.sessions.length?<EmptyState icon={<Play className="size-5" />} title={t("No sessions yet")} text={t("Finish your first session and it will be recorded here.")}/>:<Card pad={false}><ul className="divide-y divide-[var(--border)]">{data.sessions.map(s=><li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm"><span className="min-w-0"><span className="block truncate">{s.taskTitle??t(MODES.find(m=>m.value===s.mode)?.label??s.mode)}</span><span className="text-xs text-faint">{new Date(s.startedAt).toLocaleString(lang==="ar"?"ar-EG":"en",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</span></span><span className="flex items-center gap-2"><Badge tone={s.status==="completed"?"green":undefined}>{t(s.status==="completed"?"Completed":"Ended early")}</Badge><span className="tabular-nums text-muted">{Math.round(s.actualSeconds/60)}m</span></span></li>)}</ul></Card>}</div>
      </div>
    </div>
  );
}
