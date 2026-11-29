# OSSv2 PR #14–#24 Traceability & Regression Audit

**Audit date:** 2026-11-29  
**Repository:** [eslam-alaa-gg/OSSv2](https://github.com/eslam-alaa-gg/OSSv2)  
**Audited branch:** `main`  
**Audited commit:** `1440ca4608c48327c3c3c5a72007b9543705d83c08c48327c3c3c5a72007b9543705d83c`  
**Tree SHA:** `f5df95bf785802d3d14c46b61864a2784eff4604`  
**Scope:** PRs #14–#24, related commits between PR #23 and the #24 base, current Focus Zone source/assets, available CI metadata.

## 1. Executive summary

- PRs #14, #15, #17, #18, #20, #21, #22, #23 and #24 are merged.
- PRs #16 and #19 are closed without merging. Their useful changes were selectively reimplemented or superseded; their branches must not be treated as merged history.
- PR #23 initially replaced the six-scene animated SVG picker with a static-only picker and an empty Live Wallpapers placeholder. This was a real temporary UI regression. It was subsequently corrected by direct commits on the main ancestry: `37b03aad` restored the Animated Scenes section and `8ab93549` restored animated-scene preference selection/restoration. Current main exposes both static wallpapers and animated SVG scenes.
- MP4 wallpaper playback is **not implemented in current main**. The current picker explicitly says MP4 backgrounds are not installed; `public/videos/` contains only `.gitkeep`. PR #16 had local-video work on an unmerged branch; PR #19 included an `aurora.mp4` asset but it was explicitly excluded from merged PR #21.
- New wallpaper uploads are stored in browser IndexedDB, with the selected wallpaper ID in localStorage. They do not sync between browsers/devices. The legacy account-backed API and DB schema remain for compatibility and one-time migration of existing account-stored images.
- Focus timer modes, pause/resume/end/reset, stopwatch, breaks, custom duration up to seven days, timer styles, theme presets, YouTube Music, Audius, provider switching, overlays, shortcuts and Zen/fullscreen paths are present in current source. This is source-level confirmation, not a substitute for browser interaction testing.
- CI run [#46273080733](https://github.com/eslam-alaa-gg/ossv2/actions/runs/46273080733) ran against PR #24 head `aa4e8e2` and completed successfully: dependency audit, TypeScript, ESLint, production build, migrations, application health and API E2E. The merged main commit has the same tree SHA as that tested head. No local test command or manual browser session was run as part of this audit.
- The main branch is currently reported as **unprotected**, with required status checks disabled. This is a process-level regression risk.

## 2. PR history and Git identity

| PR | State | Source branch | Base SHA | Head SHA | Merge commit SHA | Commits / files | Result |
|---|---|---|---|---|---|---:|---|
| #14 | Merged | `feat/focus-zone-clean-immersive-music-20261127` | `a388569829e62453e3ece4bbd900b98d2db80d04` | `27bf1f0cca290ae4bddcc2b33921f5c7980644a4` | `d71cdce7304aa3ddf1fef1c057a47cbd5bca0525` | 16 / 6 | Focus immersive toolbar and YouTube Music; intentionally removed Ambient Sounds/old soundscape mixer |
| #15 | Merged | `fix/ossv2-youtube-search-responsive-20261128` | `d71cdce7304aa3ddf1fef1c057a47cbd5bca0525` | `425275dd290334a5d34384f1037b07251296ea1c` | `eb1d8d39c767d64d879653b9949296b625d62131` | 7 / 5 | Search fallback, player modal, mobile/fullscreen refinements |
| #16 | Closed, not merged | `fix/focus-upload-youtube-search-ui-20261128` | `eb1d8d39c767d64d879653b9949296b625d62131` | `55bd5ef242bcc161cd37d72bfee48efd404ef527` | — | 21 / 7 | Several ideas superseded by #17/#18; local video work did not reach main |
| #17 | Merged | `fix/focus-zone-music-upload-2026-11-28` | `ef75779daf59fa37f824c832225525f69c489b43` | `00b35fb1d08e152b1992dfdc78011e73bf952cac` | `51ade047fa1d348916c0b2c2a930965a7405f24e` | 14 / 13 | Timer modes, breaks, stopwatch, analytics, uploads and Audius |
| #18 | Merged | `feat/focus-zone-live-wallpapers-dismiss-2026-11-28` | `51ade047fa1d348916c0b2c2a930965a7405f24e` | `0863be692fab451daf229e6cc39fe66eb8991eff` | `91af29b64ce1df1735375876f4df7a895b6a8fdc` | 1 / 13 | Six animated SVG scenes, dismissal and isolated Focus theme |
| #19 | Closed, not merged | `fix/focus-zone-search-mixer-timer-upload-2026-11-28` | `91af29b64ce1df1735375876f4df7a895b6a8fdc` | `2bc191328924895c13a5a7bebe20e0042665e9c0` | — | 9 / 6 | Selected fixes reapplied in #21; MP4 asset excluded |
| #20 | Merged | `refactor/oss-architecture-2026-11-28` | `75ac5a8e8ecfe60690f6cacefab14e36fd99e945` | `66c29e53ab4fec658756470b2d08b72804297058` | `ba673d8c75600c6814d33896d7f0a6d96bf26aaf` | 7 / 4 | Extracted Focus domain helpers and wallpaper layer |
| #21 | Merged | `fix/focus-zone-integrated-2026-11-28` | `ba673d8c75600c6814d33896d7f0a6d96bf26aaf` | `ab1f36ef973ef8184a5e31fac4237c313ea67999` | `20c70524e46257c6f429a1489d3c29f2833d9d70` | 6 / 6 | Reapplied selected #19 fixes on refactored main |
| #22 | Merged | `feat/focus-static-wallpapers-indexeddb` | `20c70524e46257c6f429a1489d3c29f2833d9d70` | `af67772f6e9b80e432f552e23ad0fe5982a5149c` | `006b9cf80db6a946c4ed5a47a3b210cf3cfa60d7` | 1 / 8 | Added eight static JPG assets only |
| #23 | Merged | `feat/focus-wallpaper-library-indexeddb` | `006b9cf80db6a946c4ed5a47a3b210cf3cfa60d7` | `00f2fe524238a79c649fd27b23eb1de356200b1f` | `54438a02f3fb120f3c3a1dee8c35df00934af8c8` | 13 / 3 | Static picker and IndexedDB upload system; temporarily replaced animated scene picker with placeholder |
| #24 | Merged | `fix/focus-zone-qa-final` | `6c1f6cf1509142f491226ae62722c54a97b78b3b` | `aa4e8e259a0dd87cd3d45951ef5bb2b1c683673a` | `1440ca4608c48327c3c3c5a72007b9543705d83c` | 5 / 2 | Session recovery, retry backoff, Escape dismissal, duration picker placement and tests |

**Important interpretation:** GitHub's PR number does not imply that its changes automatically flow into a later-numbered PR. PR #16 and #19 were not merged. PR #21 deliberately reapplied only selected #19 fixes. PR #23 was merged, then additional direct commits on its ancestry repaired its picker regression. PR #24 is the current main tip.

## 3. Changed-file map

| PR | Changed files |
|---|---|
| #14 | `src/app/(app)/focus/page.tsx`; `src/app/api/focus/route.ts`; `src/app/api/youtube/search/route.ts`; `src/components/shell.tsx`; `src/components/youtube-music.tsx`; `src/lib/ambient.ts` |
| #15 | `src/app/(app)/dashboard/page.tsx`; `src/app/(app)/focus/page.tsx`; `src/app/api/youtube/search/route.ts`; `src/components/spotify.tsx`; `src/components/youtube-music.tsx` |
| #16 | `src/app/(app)/focus/page.tsx`; `src/app/api/focus/route.ts`; `src/app/api/youtube/search/route.ts`; `src/app/globals.css`; `src/components/youtube-music.tsx`; `src/lib/i18n.ts`; `src/lib/prefs.ts` |
| #17 | `.env.example`; `src/app/(app)/focus/page.tsx`; `src/app/api/audius/search/route.ts`; `src/app/api/audius/stream/route.ts`; `src/app/api/focus/[id]/route.ts`; `src/app/api/focus/route.ts`; `src/app/api/me/focus-background/route.ts`; `src/app/api/youtube/search/route.ts`; `src/components/audius.tsx`; `src/components/youtube-music.tsx`; `src/lib/i18n.ts`; `src/lib/server/stats.ts`; `tests/e2e.mjs` |
| #18 | `docs/focus-zone-wallpapers.md`; six `public/focus-wallpapers/*.svg` files; `src/app/(app)/focus/page.tsx`; `src/app/globals.css`; `src/components/youtube-music.tsx`; `src/lib/i18n.ts`; `src/lib/prefs.ts`; `tests/e2e.mjs` |
| #19 | `aurora.mp4`; `public/videos/.gitkeep`; `src/app/(app)/focus/page.tsx`; `src/components/audius.tsx`; `src/components/youtube-music.tsx`; `tests/e2e.mjs` |
| #20 | `docs/refactoring-roadmap.md`; `src/app/(app)/focus/page.tsx`; `src/components/focus-wallpaper-layer.tsx`; `src/lib/focus.ts` |
| #21 | `public/videos`; `public/videos/.gitkeep`; `src/app/(app)/focus/page.tsx`; `src/components/audius.tsx`; `src/components/youtube-music.tsx`; `tests/e2e.mjs` |
| #22 | Eight JPG files under `public/images/wallpapers/` (lullpane blizzard/falling-leaves/snowfall-pine-forest/window-cat; picgini neon alley/rainy tram/dream valley/red aurora lighthouse) |
| #23 | `src/app/(app)/focus/page.tsx`; `src/components/focus-wallpaper-picker.tsx`; `src/lib/focus-wallpapers.ts` |
| #24 | `src/app/(app)/focus/page.tsx`; `tests/e2e.mjs` |

## 4. Commit-to-PR index

The following is the complete commit list returned by GitHub's PR commits endpoint for each PR (short SHA + subject).

### PR #14 — 16 commits
- `f5c43584` feat(focus): simplify room and move controls into immersive menus
- `1703cff1` feat(music): add compact glass now-playing controls and results list
- `b18f225b` feat(music): search through YouTube Music WEB_REMIX endpoint
- `e67a57af` feat(focus): add theme presets to immersive settings menu
- `060a2e7e` chore(focus): stop returning unused ambient audio preferences
- `460d30ba` chore(focus): remove ambient sound generator
- `ca3ccb40` fix(music): accept YouTube Music artwork and keep search as a floating panel
- `9a061344` fix(music): validate YouTube Music thumbnail hosts
- `14bdcfb3` fix(music): correct YouTube Music search result typing
- `95fd2d7e` feat(music): add glass mixer volume controls
- `cf01908c` feat(focus): add mixer icon and align immersive controls
- `f78d00c6` fix(focus): hide duplicate global search on Focus Room
- `120326aa` fix(habits): isolate quick tracker API failures and add retry
- `1d2442d0` chore(habits): stabilize quick tracker loader callback
- `0d3bfcd5` fix(music): preserve mixer volume across track changes
- `27bf1f0cca290ae4bddcc2b33921f5c7980644a4` fix(music): keep mute state before player initialization

### PR #15 — 7 commits
- `338ec788` fix(music): add resilient YouTube search fallback
- `ffe0dcb8` fix(dashboard): make YouTube Music search opt-in
- `8ace8e5d` fix(music): anchor search panel to player
- `22a6a785` fix(focus): improve mobile wallpaper upload and fullscreen layout
- `d3536868` fix(dashboard): place YouTube search beside Music heading
- `6e0264a8` refactor(music): control dashboard search from heading
- `425275dd290334a5d34384f1037b07251296ea1c` Add on-demand YouTube video window for Focus audio-first player

### PR #16 — 21 commits (closed unmerged)
- `bf0ccab7` Improve YouTube Music search result parsing and fallback
- `fbd6f6ca` Keep YouTube search above Focus Zone and prevent play from opening video
- `248e3def` Harden Focus background upload and apply uploaded image
- `704313d0` Separate Focus appearance settings and add flexible session duration
- `f2155907` Use official YouTube Data API as primary music search
- `53d645ec` Allow Focus sessions up to seven days
- `c92b3fc5` Isolate Focus Zone accent and surface tokens from site theme
- `a2ed5b35` Remove remaining website theme dependency from Focus wallpapers
- `0d52d858` Replace static and remote Focus backgrounds with six animated scenes; close panels on outside tap
- `9d66f53a` Add animated aurora wallpaper and isolate Focus motion from site theme
- `7f32d07f` Close Focus panels when tapping unused space in the immersive layout
- `cf67e8ee` Allow closing the YouTube video window by tapping its backdrop
- `7474b05c` Keep Focus live wallpaper motion independent from website motion toggle
- `bd1806c8` Move Focus music mixer into the music search panel and remove toolbar button
- `0b5f007b` Embed the music mixer controls inside the YouTube Music search panel
- `503890e0` Add device-only video wallpapers to Focus Zone
- `d7a95b38` Add Arabic translations for local video wallpapers
- `3ba57322` Fix local video file extension validation
- `55e30f8e` Align Focus wallpaper preferences with supported scenes
- `8d942572` Restore Focus duration control icon import
- `55bd5ef242bcc161cd37d72bfee48efd404ef527` Hide keyboard shortcuts button on mobile and tablet

### PR #17 — 14 commits
- `4fa25d75` Fix Focus background upload and music search UX
- `1a8975ec` Improve Audius provider error handling
- `70d78f34` Complete Focus timer duration, break and stopwatch controls
- `99efa8ec` Fix Focus timer mode dependencies and skip behavior
- `68912ce5` Allow persisted stopwatch sessions and include them in session counts
- `5ddde4de` Complete stopwatch sessions using actual elapsed time and award focus credit safely
- `8c755fff` Include completed stopwatch time in Focus analytics
- `d3c3f8e0` Add Arabic translations for Focus timer modes and duration picker
- `1a93b951` Add E2E coverage for stopwatch and break sessions
- `d0ae03b7` Show full custom duration in the timer control
- `8faef209` Translate custom focus timer mode
- `a47b438b` Polish duration picker keyboard and fullscreen dismissal
- `27272a5c` Verify stopwatch restoration and elapsed-time recording in E2E
- `00b35fb1d08e152b1992dfdc78011e73bf952cac` fix(focus): apply next preset when skipping a session phase

### PR #18 — 1 commit
- `0863be692fab451daf229e6cc39fe66eb8991eff` Focus Zone wallpapers, outside dismissal, and isolated theme

### PR #19 — 9 commits (closed unmerged)
- `2a8a0a20` Fix Focus Zone controls, provider selection, and uploaded backgrounds
- `57e8d0b8` Keep Focus Zone search panel interactive
- `09e07f6c` Keep Focus Zone search panel interactive
- `33d6f6d7` Add Focus upload and timer regression tests
- `bc82044b` Avoid duplicate uploaded image layer in immersive Focus
- `7834e893` chore: prepare Focus Zone video assets directory
- `7bc91bf5` Add files via upload
- `bc8bfa8c` Rename public/videos/4038-360.mp4 to aurora.mp4
- `2bc191328924895c13a5a7bebe20e0042665e9c0` fix(test): correct content type regex in focus upload E2E

### PR #20 — 7 commits
- `7053aef4` refactor(focus): extract shared timer and wallpaper config
- `92a7c3fd` refactor(focus): move domain constants into lib module
- `72c294f6` refactor(focus): extract wallpaper presentation component
- `e532f721` refactor(focus): isolate wallpaper rendering from page
- `6402795d` fix(focus): import extracted wallpaper component
- `d545da4b` fix(focus): export extracted wallpaper component
- `66c29e53ab4fec658756470b2d08b72804297058` docs: add incremental OSS refactoring roadmap

### PR #21 — 6 commits
- `ee27f29f` fix(focus): integrate approved focus zone fixes
- `ff8630fd` fix(focus): integrate approved focus zone fixes
- `80564c95` fix(focus): integrate approved focus zone fixes
- `e53b6291` fix(focus): integrate approved focus zone fixes
- `bd02ad1b` chore(focus): replace placeholder file with video asset directory
- `ab1f36ef973ef8184a5e31fac4237c313ea67999` chore(focus): add public video asset directory

### PR #22 — 1 commit
- `af67772f6e9b80e432f552e23ad0fe5982a5149c` Add files via upload

### PR #23 — 13 commits
- `b5877105` feat(focus): add local wallpaper storage utilities
- `4d1d6f90` feat(focus): add static and live wallpaper picker
- `f4ebb3b9` feat(focus): integrate static wallpaper library and local uploads
- `ef32161f` chore(focus): remove obsolete wallpaper upload state
- `1a7a5c38` fix(focus): handle restricted browser storage
- `5781940e` feat(focus): localize wallpaper picker labels
- `4390b421` fix(focus): migrate legacy uploaded backgrounds into IndexedDB
- `e55e5fff` fix(focus): correct localized wallpaper picker markup
- `9932e961` fix(focus): roll back local upload when selection cannot persist
- `40b6cf57` fix(focus): persist explicit no-wallpaper selection
- `7fbfd222` fix(focus): keep no-wallpaper state in sync
- `cdcf029f` fix(focus): preserve no-wallpaper selection and legacy migration
- `00f2fe524238a79c649fd27b23eb1de356200b1f` chore(focus): keep wallpaper restore effect side-effect scoped

### PR #24 — 5 commits
- `1dace1e6` test(e2e): add Focus Zone regression coverage for session state machine and stopwatch completion
- `7d8c9f46` test(e2e): fix template literals in habit log assertions
- `b63a9035` test(e2e): restore backtick on habit log assertion
- `c13ece37` fix(focus): guard session restore, throttle completion retries, close overlays with Escape
- `aa4e8e259a0dd87cd3d45951ef5bb2b1c683673a` fix(focus): guard session restore, throttle completion retries, close overlays with Escape

## 5. Post-PR #23 main-ancestry commits

GitHub compare confirms nine commits from PR #23 merge `54438a02f3fb120f3c3a1dee8c35df00934af8c8` to PR #24's base `6c1f6cf1509142f491226ae62722c54a97b78b3b`. These commits are important because they repair the initial PR #23 wallpaper regression:

| Commit | Subject | Effect |
|---|---|---|
| `4ebf3352` | keep toolbar and shortcuts above content | Layering correction |
| `8f6a5869` | preserve saved animated wallpaper selections | Add animated scene IDs to local selection type and restoration |
| `37b03aad` | restore animated wallpaper picker options | Replace empty Live Wallpapers placeholder with six Animated Scenes |
| `8ab93549` | preserve wallpaper preferences and restore animated choices | Restore saved SVG scene selection and preference mapping |
| `bb85aedf` | translate static wallpaper names | Arabic static labels |
| `cf56dbc2` | translate restored wallpaper picker | Arabic picker copy |
| `8db463e1` | migrate legacy uploads without losing scene preference | Run legacy account-background migration even when an animated scene is selected |
| `041dbab5` | keep initial preference snapshot stable during restore | Avoid async preference race during restoration |
| `6c1f6cf1509142f491226ae62722c54a97b78b3b` | record 2026-11-29 PR triage | Documentation and PR triage record |

This chain is why the current picker has Animated Scenes even though the PR #23 diff itself replaced them with an empty placeholder.

## 6. Feature preservation matrix

| Feature | Historical source | Current main status | Classification |
|---|---|---|---|
| Immersive toolbar and Focus menus | #14, #18 | Present | Preserved with modifications |
| Ambient Sounds / legacy soundscape mixer | Pre-#14 | Removed by explicit #14 commits | Removed intentionally |
| YouTube Music search | #14, #15, #17 | Present; server API route and result UI | Preserved with modifications |
| Audio-first YouTube UI and on-demand iframe | #15 | Present; official iframe player only in separate window/modal | Preserved with modifications |
| YouTube true audio-only/background playback | Not supported by official iframe API | Not available | Missing by platform/API design |
| Mixer volume/mute | #14/#15; #19/#21 fixes | Present in YouTube and Audius components | Preserved with modifications |
| Audius provider and stream | #17; provider selector carried in #21 | Present; separate provider selector and HTML audio element | Preserved |
| Focus timer presets/custom duration | #16 concept; implemented in #17 | 25/50/120 presets, custom up to 10,080 minutes | Reimplemented/preserved |
| Start/Pause/Resume/End/Reset | #17, #19/#21, #24 | Present in Focus page and API | Preserved with modifications |
| Stopwatch | #17 | Present; persisted and recovered; actual elapsed time recorded | Preserved |
| Break/Rest modes | #17 | Present; 5/10/15/20 and custom | Preserved |
| Session recovery | #17, corrected #24 | Present; stale local-ended session guard | Preserved with modifications |
| Completion retry behavior | #24 | Five-second backoff after failed completion | Preserved |
| Timer appearance styles | #17/#20 | Ring, digital, minimal, bar, orbit | Preserved |
| Focus appearance presets | #16/#17/#18 | Isolated Focus theme presets in Focus settings | Preserved with modifications |
| Six animated SVG scenes | #18 | Assets and picker options present; temporarily hidden by #23, restored by direct commits | Preserved with modifications |
| Eight static JPG wallpapers | #22/#23 | Eight assets and picker options present | Preserved |
| MP4 wallpaper playback | #16 unmerged; #19 asset excluded from #21 | Not implemented; videos directory contains only .gitkeep | Missing/incomplete |
| Uploaded image rendering | #17, #19/#21, #23 | Present in regular and Zen/immersive layouts | Preserved with modifications |
| Uploaded image persistence | #17 account API; #23 IndexedDB | New uploads are browser-local IndexedDB | Replaced intentionally; device-local limitation |
| Legacy account-background migration | #23 and follow-up commits | Existing account API data migrates to IndexedDB when no local selection exists | Preserved with modifications |
| Legacy browser-only localStorage upload fallback | Pre-#23 source path | Old `ukiyo.focus.background` fallback is no longer read; actual affected user data cannot be determined from repository | Unable to verify / compatibility risk |
| Search overlays and dismissal | #14/#18/#19/#21/#24 | Present; outside click and Escape dismissal | Preserved with modifications |
| Keyboard shortcuts | #18/#24 | Space, S, E, F and Escape handlers exist; shortcut toolbar button is hidden below XL breakpoint | Preserved; UI intentionally hidden on small screens |
| Zen mode / fullscreen | #15–#18 | Present with fullscreen API fallback | Preserved with modifications |
| Mobile/tablet layout | #15/#16/#18 | Responsive classes and compact toolbar exist; no current browser device run performed | Source present, runtime unverified |
| Spotify widget inside Focus Zone | Legacy import removed by #24 | No Spotify Focus player; Focus provider selector is YouTube/Audius | Not part of current Focus provider UI; #24 removes unused import |

## 7. Confirmed findings and risk register

### FZ-01 — Animated SVG options were temporarily hidden by PR #23
- **Responsible change:** PR #23 commit `4d1d6f90` introduced a picker whose Live Wallpapers section was an empty placeholder; the previous six SVG choices were removed from that UI.
- **Evidence:** PR #23 patch for `src/components/focus-wallpaper-picker.tsx` replaces the animated list with “Live Wallpapers / Coming soon / No live wallpapers yet”.
- **Correction:** main-ancestry commit `37b03aad` restores Animated Scenes; `8f6a5869` and `8ab93549` restore saved scene type/selection mapping.
- **Current status:** corrected in main. The picker currently shows eight static wallpapers plus six animated SVG scenes.
- **Classification:** temporarily hidden, then preserved with modifications. No new repair currently indicated.

### FZ-02 — MP4 wallpapers are not implemented
- **Evidence:** current picker copy explicitly states “MP4 video backgrounds are not installed yet”; current tree has only `public/videos/.gitkeep`.
- **History:** PR #16 added device-only video wallpaper work on an unmerged branch. PR #19 included `aurora.mp4` but PR #19 was closed unmerged and PR #21 explicitly excluded the asset as not wired to Focus Zone.
- **Current status:** no selectable MP4 library/player or MP4 assets in main.
- **Classification:** missing/incomplete feature, not an accidental removal from a merged PR.
- **Recommendation:** implement as a separate feature only after choosing licensed/owned MP4 assets, defining mobile autoplay/mute behavior, storage limits and reduced-motion fallback.

### FZ-03 — Wallpaper upload persistence is device-local after PR #23
- **Files:** `src/lib/focus-wallpapers.ts`, `src/components/focus-wallpaper-picker.tsx`, `src/app/(app)/focus/page.tsx`.
- **Evidence:** uploads are stored in IndexedDB database `oss-focus-wallpapers`, store `uploads`; localStorage key `oss.focus.wallpaper` stores selection ID. The UI tells users the upload is saved locally on this device.
- **Impact:** the uploaded image is not synced to another browser/device and can be lost if browser site data is cleared. IndexedDB-unavailable/quota cases return errors; upload is not silently migrated to server storage.
- **Legacy behavior:** account-backed `/api/me/focus-background` GET/POST/DELETE route and DB schema remain. Existing account-stored background can be migrated to local IndexedDB.
- **Classification:** intentional persistence replacement with a user-visible device-local limitation. Preserve this behavior unless the product owner chooses cloud sync.

### FZ-04 — Legacy browser-local upload migration path changed
- **Evidence:** pre-PR #23 Focus page had a fallback reading `localStorage.getItem("ukiyo.focus.background")` and attempting migration when account API returned 404. PR #23 replaces that path with account-API-to-IndexedDB migration; current main removes the old-key read and only removes that key after a successful account-background migration.
- **Impact:** old browser-only entries under the legacy key are not actively restored by current code. Since historical values may have been Blob URLs, actual persistence across reload is uncertain; repository evidence alone cannot establish whether real users still have recoverable data.
- **Classification:** compatibility path removed; real-world data impact unable to verify.
- **Recommendation:** add a safe one-time legacy migration handler only if a supported legacy payload format can be established. Do not blindly fetch arbitrary localStorage URLs.

### FZ-05 — Ambient Sounds were intentionally removed
- **Evidence:** PR #14 commits `060a2e7e` and `460d30ba` stop returning unused ambient preferences and remove the ambient sound generator; its body explicitly says not to reintroduce Ambient Sounds/old soundscape mixer.
- **Classification:** removed intentionally, not a regression.

### FZ-06 — Main branch protection is disabled
- **Evidence:** GitHub branch API reports `main.protected=false`, protection disabled and no required status checks.
- **Impact:** future changes may reach main without required CI/review gates, increasing regression risk.
- **Recommendation:** enable branch protection and require CI status checks before merge. This requires repository settings permission and should be done as a separately approved repository-policy change.

### FZ-07 — No MP4 asset is wired to the Focus UI
- **Evidence:** PR #19’s `aurora.mp4` commit did not merge; PR #21 only adds a placeholder directory; current tree lists no video files.
- **Classification:** missing/incomplete. Do not treat `.gitkeep` as an implemented player or feature.

### FZ-08 — Browser/device verification remains outstanding
- **Evidence:** source contains responsive layouts, localStorage/IndexedDB, fullscreen and iframe/audio playback, but the audit did not run a browser session or physical mobile/tablet test.
- **Classification:** unable to verify runtime behavior. No source-only assertion should be represented as a successful UI test.

## 8. Current implementation map

- Timer state machine and UI: `src/app/(app)/focus/page.tsx`.
- Timer modes, presets, seven-day cap, wallpaper metadata and time formatting: `src/lib/focus.ts`.
- Server session creation/listing: `src/app/api/focus/route.ts`.
- Pause/resume/complete/end validation and reward accounting: `src/app/api/focus/[id]/route.ts`.
- Static wallpaper picker and animated scene picker: `src/components/focus-wallpaper-picker.tsx`.
- Static assets and IndexedDB upload persistence: `src/lib/focus-wallpapers.ts`.
- SVG scene rendering and fallback: `src/components/focus-wallpaper-layer.tsx`.
- YouTube Music search/player: `src/components/youtube-music.tsx`, `src/app/api/youtube/search/route.ts`.
- Audius player/search/stream: `src/components/audius.tsx`, `src/app/api/audius/search/route.ts`, `src/app/api/audius/stream/route.ts`.
- Legacy account background API: `src/app/api/me/focus-background/route.ts`.
- Existing E2E/API suite: `tests/e2e.mjs`.

## 9. Verification record

### CI actually executed on PR #24 head
Run [46273080733](https://github.com/eslam-alaa-gg/ossv2/actions/runs/46273080733), workflow `.github/workflows/ci.yml`, head SHA `aa4e8e259a0dd87cd3d45951ef5bb2b1c683673a9a0dd87cd3d45951ef5bb2b1c683673a`, conclusion **success**.

Completed steps:
1. Resolve and audit dependency lock.
2. Audit resolved dependency tree.
3. Install locked dependencies.
4. `npm run typecheck`.
5. `npm run lint`.
6. `npm run build`.
7. Apply database migrations.
8. Start application.
9. Wait for application health.
10. Run API end-to-end tests.

The merge commit `1440ca4608c48327c3c3c5a72007b9543705d83c` has the same tree SHA `f5df95bf` as the tested PR #24 head, so the source tree merged to main is the same tree that CI tested.

### Not run during this audit
- No local TypeScript, ESLint, build, migration, or E2E command was launched from this audit session.
- No separate unit-test suite exists in `package.json`; scripts are `dev`, `build`, `start`, `lint`, `typecheck`. The visible test suite is `tests/e2e.mjs`.
- No Playwright/Cypress browser automation or visual screenshot comparison was run.
- No manual Android/tablet/desktop playback/upload/fullscreen testing was run.
- Current main commit status shows Vercel success; the GitHub combined status endpoint did not show a fresh Actions run attached to the merge commit. CI evidence above is from the exact same tree on PR #24 head.

## 10. Prioritized remediation plan

| Priority | Work | Why | Safe scope |
|---|---|---|---|
| P0 | Protect main and require CI checks | Main is unprotected | Repository settings; separate approval |
| P1 | Add browser E2E coverage for wallpaper selection, upload, reload, IndexedDB blocked/quota, legacy migration | Source-level checks do not prove browser storage lifecycle | New tests and a dedicated test branch |
| P1 | Verify and, if needed, restore legacy browser-only background migration | Potential compatibility/data-retention gap | Only after confirming legacy payload format; no destructive cleanup |
| P1 | Test timer state transitions in browser with stale API responses and failed completion requests | #24 addresses these edge cases, but current CI is API E2E | Add deterministic component/browser tests |
| P2 | Decide whether MP4 wallpaper support is still a product requirement | No MP4 implementation/assets exist in main | Separate feature PR; licensed assets, autoplay policy, mobile and reduced-motion support |
| P2 | Add cross-device upload sync only if desired | Current upload persistence is intentionally local | Separate architecture/product decision; preserve existing local data |
| P2 | Add mobile/tablet visual regression coverage for Focus toolbar, overlays, picker and timer controls | Responsive source exists, runtime unverified | Browser matrix and screenshots |

## 11. Safe integration plan

1. Keep `main` unchanged while audit findings are reviewed.
2. Implement tests first on isolated branches based on the latest main SHA.
3. Keep any legacy migration repair separate from MP4 support and separate from UI polish.
4. Never delete existing IndexedDB records or account background rows as part of a migration repair.
5. Require TypeScript, lint, build, migration and API E2E CI; add browser E2E and screenshot review for Focus Zone.
6. Review the exact `git diff main...branch`, PR commit list, changed files and branch ancestry before opening each PR.
7. Open draft PRs for review; merge and deploy only after explicit owner approval.

**Audit outcome:** the main Focus Zone feature set is largely preserved. The most important historical regression was the temporary removal of animated SVG picker options by PR #23; that regression is already corrected on current main. The major unfinished feature is MP4 wallpapers. The major product trade-off is device-local IndexedDB uploads. The main engineering/process gap is the lack of branch protection and the absence of browser-level verification in the available CI workflow.
