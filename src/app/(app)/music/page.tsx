"use client";
/* eslint-disable @next/next/no-img-element */
import { Link2Off, Monitor, Music2, Smartphone, Speaker, Video } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useApp } from "@/components/providers";
import { MusicBridgePanel } from "@/components/music-bridge";
import { YouTubeMusicPlayer, type YouTubePlayerCardPayload } from "@/components/youtube-music";
import { AudiusPlayer, type AudiusPlayerCardPayload } from "@/components/audius";
import { OpenInSpotify, useProgress, useSpotify, type NPTrack } from "@/components/spotify";
import { PlayerStylePicker, StyledMusicPlayer, type MusicProviderId } from "@/components/player-styles";
import { Badge, Button, Card, EmptyState, Field, PageHeader, Segmented, Skeleton, Switch, useUI } from "@/components/ui";
import { api, useFetch } from "@/lib/client";

const ERRORS: Record<string, string> = {
  access_denied: "You declined the Spotify authorization. Nothing was connected.",
  invalid_state: "The authorization response couldn't be verified (state mismatch). Please try connecting again.",
  token_exchange_failed: "Spotify authorization could not be completed. Check your Spotify app configuration and try again.",
  connection_failed: "Spotify authorized the account, but Ukiyo couldn't securely save the connection. Please try connecting again.",
  not_configured: "Spotify isn't available right now. Please try again later or contact the site administrator.",
  demo: "Spotify connection is disabled in Demo Mode. Create an account to connect your own.",
};
type Device = { id: string; name: string; type: string; active: boolean; restricted: boolean; volume: number | null };
type Recent = { playedAt: string; track: NPTrack }[];

function MusicBridgeLink({ label }: { label: string }) {
  return <Link href="/music?tab=detection&pair=android" className="glass-btn btn-secondary inline-flex h-10 items-center gap-2 px-4 text-sm"><Smartphone className="size-4" />{label}</Link>;
}

function DeviceIcon({ type }: { type: string }) {
  const t = type.toLowerCase();
  return t.includes("phone") ? <Smartphone className="size-4" /> : t.includes("speaker") ? <Speaker className="size-4" /> : <Monitor className="size-4" />;
}

function Inner() {
  const { prefs, savePrefs, t, lang } = useApp();
  const { run, toast, confirm } = useUI();
  const sp = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<"spotify" | "youtube" | "audius" | "detection">("spotify");
  const selectTab = (value: string) => { const next = value as "spotify" | "youtube" | "audius" | "detection"; setTab(next); router.replace(next === "spotify" ? "/music" : `/music?tab=${next}`, { scroll: false }); };
  const tabControl = <Segmented value={tab} onChange={selectTab} label={t("Music sections")} options={[{ value: "spotify", label: "Spotify" }, { value: "youtube", label: "YouTube Music" }, { value: "audius", label: "Audius" }, { value: "detection", label: t("Music Detection") }]} />;
  const { status, np, error, errorCode, loadingStatus, refresh, reloadStatus, setBoost } = useSpotify();
  const progress = useProgress(np);
  const connected = !!status?.connected;
  const premium = status?.profile?.product === "premium";
  const track = np && !np.idle && np.playing ? np.track : null;
  const recent = useFetch<{ items: Recent }>(connected ? "/api/spotify/recent" : null);
  const devices = useFetch<{ devices: Device[] }>(connected ? "/api/spotify/devices" : null);
  const artistId = track?.artists[0]?.id;
  const artist = useFetch<{ name: string; genres: string[]; followers: number | null; image: string | null; url: string | null }>(connected && artistId ? `/api/spotify/artist?id=${artistId}` : null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setBoost(tab === "spotify"); return () => setBoost(false); }, [setBoost, tab]);
  useEffect(() => { const requested = sp.get("tab"); if (requested === "youtube" || requested === "audius" || requested === "detection") setTab(requested); else if (!requested) setTab("spotify"); if (sp.get("connected")) { toast("success", t("Spotify connected")); reloadStatus(); } }, [sp]); // eslint-disable-line react-hooks/exhaustive-deps
  const urlError = sp.get("error");
  const ar = lang === "ar";

  // Style-specific player presentations. Render props swap only the track card;
  // the playback engines, search panels and provider integrations stay untouched.
  const renderYouTubeCard = (p: YouTubePlayerCardPayload) => (
    <StyledMusicPlayer
      provider="youtube"
      title={p.title}
      artist={p.artist}
      artwork={p.artwork}
      playing={p.playing}
      hasTrack={p.hasTrack}
      positionMs={p.currentTime * 1000}
      durationMs={p.duration * 1000}
      onToggle={p.onToggle}
      onPrevious={p.onPrevious}
      onNext={p.onNext}
      onSeek={(positionMs) => p.onSeek(positionMs / 1000)}
      trailing={
        <button type="button" className="mpl-btn h-8 gap-1.5 px-3 text-[11px] font-medium" onClick={p.onShowVideo}>
          <Video className="size-3.5" aria-hidden />
          {p.videoOpen ? (ar ? "تكبير الفيديو" : "Expand video") : (ar ? "عرض الفيديو" : "Show video")}
        </button>
      }
    />
  );
  const renderAudiusCard = (p: AudiusPlayerCardPayload) => (
    <StyledMusicPlayer
      provider="audius"
      title={p.title}
      artist={p.artist}
      artwork={p.artwork}
      playing={p.playing}
      hasTrack={p.hasTrack}
      positionMs={p.currentTime * 1000}
      durationMs={p.duration * 1000}
      onToggle={p.onToggle}
      onPrevious={p.onPrevious}
      onNext={p.onNext}
      onSeek={(positionMs) => p.onSeek(positionMs / 1000)}
    />
  );

  if (tab === "detection") return <><PageHeader title={t("Music")} subtitle={ar ? "اكتشف الموسيقى التي تعمل على أجهزتك المرتبطة." : "See music detected from your paired devices."} actions={tabControl} /><div className="mx-auto w-full max-w-3xl space-y-4"><PlayerStylePicker className="mb-0" /><Card><MusicBridgePanel renderNowPlaying={(p) => <StyledMusicPlayer provider="detection" title={p.title} artist={p.artist} album={p.album} artwork={p.artwork} playing={p.playing} hasTrack={p.hasTrack} positionMs={p.progressMs ?? 0} durationMs={p.durationMs ?? 0} deviceName={[p.appName, p.deviceName].filter(Boolean).join(" · ") || null} />} /></Card></div></>;
  if (tab === "audius") {
    return <>
      <PageHeader title={t("Music")} subtitle={ar ? "ابحث في مكتبة Audius الموسيقية وشغّلها داخل Ukiyo." : "Search the Audius catalog and play it inside Ukiyo."} actions={tabControl} />
      <PlayerStylePicker />
      <Card className="mx-auto max-w-3xl"><AudiusPlayer searchPlacement="flow" renderPlayerCard={renderAudiusCard} /></Card>
    </>;
  }
  if (tab === "youtube") {
    return <>
      <PageHeader title={t("Music")} subtitle={ar ? "ابحث عن الأغاني واخترها وشغّلها داخل Ukiyo." : "Search, choose and play songs inside Ukiyo."} actions={tabControl} />
      <PlayerStylePicker />
      <Card className="mx-auto max-w-3xl"><YouTubeMusicPlayer searchPlacement="flow" renderPlayerCard={renderYouTubeCard} /></Card>
    </>;
  }


  async function control(action: string, extra: object = {}) {
    setBusy(true);
    const ok = await run(() => api("/api/spotify/control", { body: { action, ...extra } }));
    setBusy(false);
    if (ok !== undefined) { setTimeout(() => refresh().catch(() => {}), 500); if (action === "transfer") devices.reload(); }
  }
  async function disconnect() {
    if (!(await confirm(t("Disconnect Spotify? Stored tokens will be deleted from Ukiyo."), t("Disconnect")))) return;
    if (await run(() => api("/api/spotify/disconnect", { method: "POST", body: {} }), t("Spotify disconnected"))) reloadStatus();
  }

  if (loadingStatus) return <><PageHeader title={t("Music")} /><Skeleton className="h-96" /></>;

  if (!status?.configured) {
    return (
      <>
        <PageHeader title={t("Music")} subtitle={t("Your Spotify, inside Ukiyo.")} actions={<div className="flex flex-wrap items-center justify-end gap-2">{tabControl}<MusicBridgeLink label={lang === "ar" ? "الحصول على رمز الجهاز من Ukiyo" : "Get device token from Ukiyo"} /></div>} />
        <Card className="mx-auto max-w-xl py-10 text-center">
          <span className="mx-auto mb-4 grid size-16 place-items-center rounded-3xl bg-card text-muted"><Music2 className="size-8" /></span>
          <h2 className="text-xl font-semibold">{lang === "ar" ? "Spotify غير متاح حاليًا" : "Spotify is temporarily unavailable"}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">{lang === "ar" ? "خدمة ربط Spotify غير جاهزة في الوقت الحالي. حاول مرة أخرى لاحقًا، أو تواصل مع مسؤول الموقع." : "Spotify connection isn't ready right now. Please try again later or contact the site administrator."}</p>
        </Card>
      </>
    );
  }

  if (!connected) {
    return (
      <>
        <PageHeader title={t("Music")} subtitle={t("Your Spotify, inside Ukiyo.")} actions={<div className="flex flex-wrap items-center justify-end gap-2">{tabControl}<MusicBridgeLink label={lang === "ar" ? "الحصول على رمز الجهاز من Ukiyo" : "Get device token from Ukiyo"} /></div>} />
        {(urlError || errorCode === "expired") && <p role="alert" className="mb-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{errorCode === "expired" ? t("Your Spotify authorization expired. Please reconnect.") : t(ERRORS[urlError!] ?? "Spotify returned an error: {error}").replace("{error}", urlError ?? "")}</p>}
        <Card className="mx-auto max-w-xl py-10 text-center">
          <span className="mx-auto mb-4 grid size-16 place-items-center rounded-3xl bg-card text-accent"><Music2 className="size-8" /></span>
          <h2 className="text-xl font-semibold">{t("Connect Spotify")}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">{t("See what's playing, browse recently played tracks, control playback (Premium) and let album artwork tint your workspace.")}</p>
          <Link href="/api/spotify/connect" prefetch={false} className="glass-btn btn-primary mt-6 h-11 px-6"><Music2 className="size-4" /> {t("Connect Spotify")}</Link>
          <div className="mx-auto mt-6 max-w-sm rounded-xl bg-card p-4 text-start text-xs text-muted"><p className="mb-1.5 font-medium text-fg">{t("Permissions requested (minimum needed)")}</p><ul className="space-y-1"><li>{t("• Read your current playback & devices")}</li><li>{t("• Read recently played tracks")}</li><li>{t("• Control playback (Premium only)")}</li><li>{t("• Read your plan type to know if controls work")}</li></ul></div>
        </Card>
      </>
    );
  }

  const npActive = !!np && !np.idle;
  // The provider behind the merged now-playing feed is detected dynamically:
  // bridge tracks (Music Detection) carry a `bridge-` id, everything else is Spotify.
  const detectedProvider: MusicProviderId = np && !np.idle && np.track.id.startsWith("bridge-") ? "detection" : "spotify";
  const playerTrack = np && !np.idle ? np.track : null;
  return (
    <>
      <PageHeader title={t("Music")} subtitle={t("Now playing from your Spotify account.")} actions={<>{tabControl}<MusicBridgeLink label={lang === "ar" ? "الحصول على رمز الجهاز من Ukiyo" : "Get device token from Ukiyo"} /><Badge tone="green"><span className="size-1.5 rounded-full bg-emerald-400" /> {t("Connected")}</Badge><OpenInSpotify url={track?.url} /></>} />
      <PlayerStylePicker />
      {error && errorCode !== "rate_limited" && <p role="alert" className="mb-4 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">{error} <button className="underline" onClick={() => refresh().catch(() => {})}>{t("Retry")}</button></p>}
      {errorCode === "rate_limited" && <p role="status" className="mb-4 text-xs text-amber-300">{error}</p>}

      <StyledMusicPlayer
        provider={detectedProvider}
        title={playerTrack?.title ?? null}
        artist={playerTrack ? playerTrack.artists.map((a) => a.name).join(", ") : null}
        album={playerTrack?.album.name ?? null}
        artwork={playerTrack?.album.image ?? null}
        playing={np && !np.idle ? np.playing : false}
        hasTrack={npActive}
        positionMs={progress}
        durationMs={playerTrack?.durationMs ?? 0}
        canControl={premium}
        busy={busy}
        deviceName={np?.device?.name ?? null}
        shuffle={np && !np.idle ? np.shuffle : null}
        statusHint={np?.idle && np.device ? (ar ? `آخر جهاز: ${np.device.name}` : `Last device: ${np.device.name}`) : null}
        onToggle={() => control(np && !np.idle && np.playing ? "pause" : "play")}
        onPrevious={() => control("previous")}
        onNext={() => control("next")}
        onSeek={(positionMs) => control("seek", { positionMs: Math.round(positionMs) })}
        externalHref={playerTrack?.url ?? null}
      />
      {!premium && <div className="mt-4 rounded-xl border border-line bg-card p-4 text-sm text-muted"><p>{t("Playback controls are available with")} <b className="text-fg">{t("Spotify Premium")}</b> {t("(a Spotify API requirement)")}{status?.profile?.product ? ` — your plan is “${status.profile.product}”` : ""}. {t("Use Spotify to control playback.")}</p><div className="mt-3"><OpenInSpotify /></div></div>}

      <div className="mt-[var(--gap)] grid gap-[var(--gap)] lg:grid-cols-3">
        <Card>
          <h3 className="mb-3 text-sm font-medium text-muted">{t("Album")}</h3>
          {track ? <div className="space-y-1 text-sm"><p className="font-medium">{track.album.name}</p>{track.album.releaseDate && <p className="text-muted">{t("Released")} {track.album.releaseDate}</p>}{track.album.totalTracks && <p className="text-muted">{track.album.totalTracks} {t("tracks")}</p>}<div className="pt-3"><OpenInSpotify url={track.album.url ?? track.url} label={t("Open album")} /></div></div> : <p className="text-sm text-muted">{t("Play something to see album details.")}</p>}
        </Card>
        <Card>
          <h3 className="mb-3 text-sm font-medium text-muted">{t("Artist")}</h3>
          {track && artist.data ? <div className="flex items-start gap-3">{artist.data.image && <img src={artist.data.image} alt="" className="size-14 rounded-full object-cover" />}<div className="min-w-0 text-sm"><p className="font-medium">{artist.data.name}</p>{artist.data.genres.length > 0 && <p className="mt-1 flex flex-wrap gap-1">{artist.data.genres.slice(0, 3).map((g) => <Badge key={g}>{g}</Badge>)}</p>}{artist.data.followers !== null && <p className="mt-1 text-muted">{artist.data.followers.toLocaleString(lang === "ar" ? "ar-EG" : "en")} {t("followers")}</p>}{artist.data.url && <div className="pt-3"><OpenInSpotify url={artist.data.url} label={t("Open artist")} /></div>}</div></div> : track ? <p className="text-sm text-muted">{artist.loading ? t("Loading…") : artist.error ? (lang === "ar" ? t("Something went wrong.") : artist.error) : track.artists.map((a) => a.name).join(", ")}</p> : <p className="text-sm text-muted">{t("Play something to see artist details.")}</p>}
        </Card>
        <Card>
          <h3 className="mb-3 text-sm font-medium text-muted">{t("Spotify profile")}</h3>
          <div className="flex items-center gap-3">{status?.profile?.imageUrl ? <img src={status.profile.imageUrl} alt="" className="size-12 rounded-full object-cover" /> : <span className="grid size-12 place-items-center rounded-full bg-card"><Music2 className="size-5" /></span>}<div className="min-w-0 text-sm"><p className="truncate font-medium">{status?.profile?.displayName || status?.profile?.spotifyUserId || t("Spotify user")}</p><p className="text-muted capitalize">{status?.profile?.product || t("plan unknown")}</p></div></div>
        </Card>
      </div>

      <div className="mt-[var(--gap)] grid gap-[var(--gap)] lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-medium text-muted">{t("Devices")}</h3><Button size="sm" variant="ghost" onClick={devices.reload}>{t("Refresh")}</Button></div>
          {devices.error ? <p className="text-sm text-amber-300">{lang === "ar" ? t("Something went wrong.") : devices.error}</p> : !devices.data ? <Skeleton className="h-16" /> : devices.data.devices.length === 0 ? <p className="text-sm text-muted">{t("No devices found. Open Spotify on a phone, computer or speaker.")}</p> : <ul className="space-y-2">{devices.data.devices.map((d) => <li key={d.id} className="flex items-center gap-3 rounded-xl bg-card px-3 py-2.5 text-sm"><DeviceIcon type={d.type} /><span className="min-w-0 flex-1 truncate">{d.name}<span className="ms-2 text-xs text-faint">{t(d.type)}</span></span>{d.active ? <Badge tone="green">{t("Active")}</Badge> : premium && !d.restricted ? <Button size="sm" onClick={() => control("transfer", { deviceId: d.id })}>{t("Play here")}</Button> : <Badge>{d.restricted ? t("Restricted") : t("Premium only")}</Badge>}</li>)}</ul>}
        </Card>
        <Card>
          <h3 className="mb-3 text-sm font-medium text-muted">{t("Recently played")}</h3>
          {recent.error ? <p className="text-sm text-amber-300">{lang === "ar" ? t("Something went wrong.") : recent.error}</p> : !recent.data ? <Skeleton className="h-24" /> : recent.data.items.length === 0 ? <EmptyState icon={<Music2 className="size-5" />} title={t("No recent tracks")} /> : <ul className="max-h-72 space-y-1 overflow-y-auto">{recent.data.items.map((r, i) => <li key={r.playedAt + i}><a href={r.track.url ?? "#"} target="_blank" rel="noreferrer noopener" className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-card">{r.track.album.image ? <img src={r.track.album.image} alt="" className="size-10 rounded-lg object-cover" /> : <span className="size-10 rounded-lg bg-card" />}<span className="min-w-0 flex-1"><span className="block truncate text-sm">{r.track.title}</span><span className="block truncate text-xs text-muted">{r.track.artists.map((a) => a.name).join(", ")}</span></span></a></li>)}</ul>}
        </Card>
      </div>

      <Card className="mt-[var(--gap)]">
        <h3 className="mb-3 text-sm font-medium text-muted">{t("Preferences")}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Dynamic Album Ambience")} hint={t("A very subtle glow tinted by the current album artwork.")}><Switch checked={prefs.spotify.ambience} label={t("Dynamic Album Ambience")} onChange={(v) => run(() => savePrefs({ spotify: { ...prefs.spotify, ambience: v } }))} /></Field>
          <Field label={t("Auto-refresh now playing")} hint={t("Polls Spotify only while this tab is visible.")}><Switch checked={prefs.spotify.autoRefresh} label={t("Auto refresh")} onChange={(v) => run(() => savePrefs({ spotify: { ...prefs.spotify, autoRefresh: v } }))} /></Field>
        </div>
        <div className="mt-5 border-t border-line pt-4"><Button variant="danger" onClick={disconnect}><Link2Off className="size-4" /> {t("Disconnect Spotify")}</Button></div>
      </Card>
    </>
  );
}

export default function MusicPage() {
  return <Suspense><Inner /></Suspense>;
}
