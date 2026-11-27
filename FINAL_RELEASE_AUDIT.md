# TADABBUR | تَدَبُّر — Final Release Candidate Audit Report

**Audit Date:** 2026-11-27  
**Target Build:** Local Production Release Candidate (`dist/`)  
**Scope:** End-to-end engineering, visual design ("Fajr" Light / "Layl" Dark), mobile-first responsiveness, accessibility, data integrity, PWA offline durability, and GitHub Pages subpath (`/TADABBUR/`) readiness — prior to owner publication.

---

## 1. Executive Summary

All critical and functional blocking issues identified during audit have been repaired, rebuilt into a clean production bundle (`dist/`), and verified against automated tests (`12/12` test files, `114/114` tests), headless Chromium CDP checks (`26` viewports/DPI configs, zero horizontal overflow, zero clipping, `100%` WCAG AA text contrast compliance), end-to-end interactive flows, strict GitHub Pages subpath routing (`/TADABBUR/`), and real offline Service Worker reload testing.

**Release Candidate Status:** **READY FOR OWNER PUBLICATION REVIEW** (no remote push, publish, deploy, or Android setup has been performed).

---

## 2. Root-Cause Defects Found & Repaired

| Priority | Component / File | Root Cause Identified | Repair Applied & Verified |
| :--- | :--- | :--- | :--- |
| **P0** | `src/pwa/registerServiceWorker.ts` | Registered `sw.js` inside `window.addEventListener('load', ...)` invoked from React `useEffect`. When `document.readyState === 'complete'` had already fired before effect execution, `sw.js` never registered (`navigator.serviceWorker.ready` stalled). | Checks `document.readyState === 'complete'` to invoke `register()` immediately, falling back to `{ once: true }` `'load'` listener when still loading. Verified `swReady: true` and `swControlling: true`. |
| **P0** | `public/sw.js` & `vite.config.ts` | HTML/JSON stale-shell risk on updates, missing hashed JS/CSS bundle entries in `PRECACHE_ASSETS`, and Promise-truthy fallback bug on offline navigation. Also emitted an exposed `792 KB` JS source map in `dist/assets/`. | Updated `sw.js` to Network-First for navigation (`caches.match('./index.html')` with `./` fallback) and `.json` manifests/packages, Cache-First for fonts and hashed assets. Configured `build.sourcemap: false` and added `pwaPrecacheAssetsPlugin()` in `vite.config.ts` to inject `./assets/*.{js,css,woff2,svg,png,webp}` into `dist/sw.js`. |
| **P1** | `src/infrastructure/packages/TafsirPackageManager.ts`, `App.tsx`, `QuranVerseCard.tsx`, `TafsirStudyView.tsx`, `TafsirSourcesView.tsx` | Hardcoded root path `/data/tafsir/...` 404s when hosted on GitHub Pages subpath (`https://<user>.github.io/<repo>/`). | Added `resolveTafsirBaseUrl(sourceId)` derived from `import.meta.env.BASE_URL`. Strict `/TADABBUR/` HTTP server audit verified `rootLeakRequests: []` and `httpErrorsOnline: []`. |
| **P1** | `src/presentation/components/QuranBrowserView.tsx` | Clicking a saved verse in Favorites ("المصحف") while `QuranBrowserView` mounted fresh ran the mount Surah `useEffect` right after the `navigationNonce` sync effect, overwriting `[fromVerse, toVerse]` back to `1..10` and hiding target Ayahs like `2:255`. | Computed initial window synchronously via `getInitialWindow()` and guarded `prevSurahIdRef` + `lastHandledNonceRef` so mounted jumps navigate cleanly to the exact target verse (`hasAyah255: true`). Also fixed numeric range input state (`fromInput`/`toInput`) clamped on submit/blur. |
| **P1** | `src/index.css` (`@media (max-width: 640px)`) | `clamp(1.38rem, 5vw, var(--quran-font-size))` locked mobile Uthmani text (`390px`) to `1.38rem` (`22.08px`) regardless of `normal`, `large`, or `xlarge` setting. | Replaced clamp with responsive CSS variables per `body.quran-font-*` class at `<= 640px`. Verified real pixel progression on mobile: `23.68px` (Normal) -> `27.52px` (Large) -> `32.32px` (X-Large). |
| **P1** | `src/index.css` (Dark Mode Buttons & Tokens) | Dark primary buttons rendered illegible dark text (`#0d1412`) or missing token fallbacks (`--btn-primary-bg`, `--bg-card`, `--bg-hover`, `--text-muted`). | Introduced refined warm ivory **Fajr** (Light) and nocturnal basalt emerald **Layl** (Dark) palettes separating `--color-primary` text accents from `--btn-primary-bg` (`#1C6B4F`) / `--btn-primary-fg` (`#FFFFFF`), lifting dark primary CTA contrast to `6.43:1+`. |
| **P1** | `src/presentation/components/ChatView.tsx` & `src/index.css` | Auto-scrolling to `messagesEndRef` at bottom overshot past long verse + Tafsir answers straight down to the Footer; initial empty state also risked scroll displacement. | Attached `lastMessageRef` to newest message row (`scroll-margin-top: 84px; block: 'start'`) when message count increases, keeping welcome hero at `scrollY: 0` and aligning new answers cleanly at `84px` below the sticky header. |
| **P1** | `src/presentation/components/QuranBrowserView.tsx`, `TafsirStudyView.tsx`, `FavoritesView.tsx`, `App.tsx` | Surah 2–114 (except 9) displayed duplicate Basmalah on Verse 1 below the Surah Basmalah banner. | Added visual `hideBismillahPrefix` display & copy formatting (`verseTextWithoutBismillah`) while keeping canonical IndexedDB records 100% verbatim. |
| **P2** | `src/presentation/components/TafsirSourcesView.tsx`, `SecondaryMenuDrawer.tsx`, `AboutModal.tsx`, `SettingsView.tsx`, `App.tsx` | Uninstall used blocking native `window.confirm()`, drawer rows used clickable `<div>`, modals lacked `Escape`/focus-return/scroll-lock and `aria-labelledby`, and Section B details in `TafsirSourcesView` had untranslated copy. | Added two-step inline `.source-confirm-uninstall` (`nativeDialogsCount: 0`), `<button className="drawer-conv-select-btn">`, `Escape` handling, `previousFocusRef` focus restore, localized Section B accordion, and `ar-EG` date/time formatting in Arabic UI. |
| **P2** | `src/infrastructure/database/connection.ts` | IndexedDB connection lacked `onversionchange` handler, risking multi-tab upgrade lockouts. | Added `db.onversionchange = () => { db.close(); };` inside `request.onsuccess`. |
| **P2** | `src/index.css` (Ultra-narrow `320px` & Landscape phones) | Action labels (`اسأل المساعد`) wrapped to tall uneven buttons on compact viewports; landscape height `390px` left the Quran control bar filling almost the whole screen. | Added `.label-full` / `.label-compact` responsive rules up to `480px`, tightened `320px–375px` source segments/chips/inputs, and compacted `.quran-control-bar` under `@media (max-height: 520px) and (max-width: 920px)`. |

---

## 3. Build, Unit & Integration Verification (Executed After Final Code Edit)

| Check | Command | Outcome | Notes |
| :--- | :--- | :--- | :--- |
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS (Exit 0)** | 0 errors. |
| Automated Test Suite | `npm test` (`vitest run`) | **PASS (Exit 0)** | **12 / 12 test files passed**, **114 / 114 tests passed** in `18.21s`. Includes parser, search normalizer, IndexedDB seeding/idempotence, Quran invariants (6,236 Ayahs), retrieval engine, conversational engine, XSS/sanitization security checks, PWA `sw.js` checks, Tafsir quality transparency, Ibn Kathir & Al-Muyassar SHA-256 package integrity and quarantine enforcement. |
| Production Bundle | `npm run build` (`tsc && vite build`) | **PASS (Exit 0)** | Built in `2.21s`; `0` `.map` files in `dist/`; `dist/sw.js` verified containing all built hashed `./assets/*` files + `./fonts/*`. |

---

## 4. Responsive, Visual & Contrast Audit Results (`scripts/final_release_candidate_audit.mjs`)

- **Viewports Tested (`26` total configurations):**
  `320x740`, `344x882`, `360x780`, `375x667`, `375x812`, `390x844` (DSF 1, 2, 3), `412x915`, `430x932`, `440x956`, `667x375` (Landscape SE), `844x390` (Landscape Phone), `915x412` (Landscape Large), `540x720`, `640x960`, `768x1024`, `820x1180`, `860x900`, `1024x768`, `1024x1366`, `1280x720`, `1366x768`, `1440x900`, `1536x864`, `1920x1080`.
  - **Horizontal Overflow (`scrollWidth > innerWidth`):** `0 / 26` (`NONE`)
  - **Clipped Controls:** `0 / 26` (`NONE`)
  - **Mobile Touch Targets (`< 44x44` on `<= 860px`):** `0` violations (`NONE`)
- **WCAG Contrast Measurements (Measured Against Effective Computed Backgrounds):**
  - **Light Mode ("Fajr"):** All audited foregrounds passed `>= 4.5:1` (`6.2:1` `.btn-toolbar-tool` up to `15.26:1` `.quran-scripture-text`, `9.57:1` `.btn-toolbar-primary`, `9.49:1` `.banner-surah-title`, `8.63:1` header/nav active labels).
  - **Dark Mode ("Layl"):** All audited foregrounds passed `>= 4.5:1` (`6.43:1` `.btn-toolbar-primary` white on `#1C6B4F`, `14.46:1` `.quran-scripture-text` `#F4F1E8` on `#13231D`, `10.82:1` `.mobile-nav-btn.active`, `10.73:1` `.brand-name-ar`, `9.2:1` `.footer-legal-notice`).

---

## 5. E2E Functional, Subpath & Real Offline PWA Verification

- **Quran & Favorites Navigation:** Surah 2 Verse 1 displays clean `"الٓمٓ﴿1﴾"` while the Surah banner displays single ornamented Basmalah; booking `2:255` -> navigating away -> clicking "المصحف" in Favorites jumps accurately to Surah `2` with `#ayah-255` mounted (`surahVal: "2"`, `hasAyah255: true`).
- **Tafsir Quality & Empty-State Restraint:**
  - Surah `109:1` (Ibn Kathir absent in active dataset): displays neutral explanatory state and verified switch button (`"عرض التفسير الميسّر لهذه الآية"`).
  - Surah `99:1` (neither source mapped in production datasets): displays safer scholarly wording (`"لا يتوفر في قاعدة البيانات الحالية..."`) with **no** false switch button (`hasFalseSwitchBtn: false`).
  - Surah `2:255` in Study Studio (Ibn Kathir): `.study-reading-progress` progress track and `.tafsir-quality-indicator` badge render accurately alongside 42 formatted paragraphs.
- **Assistant & Drawer:** Welcome view sits at `scrollY: 0` with composer clearing `.mobile-bottom-nav` (`toastBottom: 768 <= navTop: 779`); `'آية الكرسي'` aligns response card at `84px` top; explicit `'تفسير آية الكرسي'` auto-expands `.inline-tafsir-drawer` (`true`); Secondary Drawer renders semantic `<button className="drawer-conv-select-btn">`; overlays close cleanly with `Escape`.
- **GitHub Pages Subpath (`/TADABBUR/`) & Offline Reload:**
  - Strict Node HTTP server returning `404` outside `/TADABBUR/` recorded `rootLeakRequests: []` and `httpErrorsOnline: []`.
  - Installed `Al-Muyassar` under `/TADABBUR/` subpath cleanly via relative URL resolution.
  - Verified `swReady: true` and `swControlling: true` on normal reload.
  - Enabled Chrome DevTools `Network.emulateNetworkConditions({ offline: true })` and executed `Page.reload({ ignoreCache: false })`: app hydrated completely offline (`offlineHydrated: true`), displayed cached Tafsir commentary in Study Studio (`offlineTafsirWorked: true`), answered `'آية الكرسي'` deterministically in Chat (`offlineChatWorked: true`), with **0 console or runtime page errors**.

---

## 6. Screenshot Evidence & Known Notes

- **Screenshot Evidence Directory:** `FINAL_RELEASE_SCREENSHOTS/` (`compact-mobile/`, `mobile/`, `tablet/`, `desktop/`, `light/`, `dark/` — 31 unique rendered viewport states organized across 62 files). Every screenshot category (`320px`, `390px` light/dark across views/modals/footer, `844x390` landscape, `768px` tablet, `1440px` desktop) was directly inspected.
- **Repository Hygiene Note for Owner:** Temporary intermediate folders from prior verification runs (`owner_acceptance_empty_state/`, `owner_acceptance_viewport/`, prior historical root audit reports, and `scripts/` extraction utilities) remain untracked on disk so no source or historical files were removed without explicit authorization. Deploy `dist/` (or configure GitHub Pages Actions workflow) from clean release commit when ready.
- **E2E Script Reporting Note:** In `scripts/final_release_candidate_audit.mjs`, the inline check object key `'كبير جدًا'` (tanween placement difference vs `'كبير جداً'` used in `SettingsView.tsx`) caused the script's summary flag `strictlyIncreasing` to report `false` despite the measured computed sizes in `temp_ocr/final_release_audit_results.json` strictly increasing: `23.68px` -> `27.52px` -> `32.32px`.
