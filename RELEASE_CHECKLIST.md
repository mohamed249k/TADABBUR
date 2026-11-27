# TADABBUR | تَدَبُّر — Release Candidate Checklist

**Target:** Local Release Candidate (`dist/`) before GitHub Pages Public Beta  
**Verification Date:** 2026-11-27

---

## Code, Types & Automated Tests
- [x] `npm run typecheck` (`tsc --noEmit`) passed with **0 errors**.
- [x] `npm test` (`vitest run`) passed all **12 test files / 114 tests** cleanly after final code & CSS edits.
- [x] `npm run build` (`tsc && vite build`) succeeded in `2.21s` with **0 errors** and **0 `.map` files** in `dist/assets/`.
- [x] `dist/sw.js` precache array verified to include `./`, `./index.html`, `./favicon.svg`, `./manifest.webmanifest`, `./fonts/*.woff2`, and all hashed `./assets/*.{js,css,woff2}` chunks.

## Data Integrity & Content Governance
- [x] Canonical Uthmani Quran text (114 Surahs / 6,236 Ayahs) preserved unaltered in IndexedDB and source JSON.
- [x] Duplicate Basmalah prefix visually omitted on Verse 1 of Surahs 2–114 (except 9) where the Surah ornamental banner displays Basmalah, preserving Surah 1 (`الفاتحة 1`) intact.
- [x] Both `Al-Muyassar` (`3,792` active passages / `4,340` Ayahs) and `Ibn Kathir` v1.2.0 SHA-256 package integrity & quarantine rules verified intact.
- [x] Empty states (`109:1` Ibn Kathir, `99:1` both sources) show verified alternate actions only when available and never fabricate fallback commentary.

## Mobile-First, Responsive & Accessibility
- [x] **26 viewport configurations** (`320x740` compact mobile through `1920x1080` desktop, including landscape `844x390`, `667x375`, `915x412` and DSF `1x/2x/3x`) passed with `0` horizontal overflows, `0` clipped buttons, and `0` sub-44px mobile touch targets.
- [x] Light Mode ("Fajr") and Dark Mode ("Layl") measured **>= 4.5:1 WCAG contrast** across audited UI controls, scripture, active chips, primary buttons (`6.43:1` dark / `9.57:1` light), and footer text.
- [x] Mobile Quran font scaling responds cleanly to Settings (`23.68px` -> `27.52px` -> `32.32px`).
- [x] Modals and Secondary Drawer support `Escape` closing, body scroll lock, focus restoration, ARIA `aria-labelledby`, semantic `<button>` list items, and non-blocking inline uninstall confirmation (`0` native browser `confirm()` dialogs).

## GitHub Pages Subpath & Offline PWA
- [x] Served strictly under `/TADABBUR/` subpath with **0 root-leak requests** and **0 HTTP 4xx/5xx responses**.
- [x] Service Worker registers immediately even when `document.readyState === 'complete'` (`swReady: true`, `swControlling: true`).
- [x] Real Chromium CDP offline reload (`Network.emulateNetworkConditions({ offline: true })`) verified full Quran hydration, offline Tafsir Study retrieval, and deterministic Chat Assistant responses with **0 console or page errors**.

## Owner Publication Actions (Manual — Outside Agent Scope)
- [ ] Review screenshots inside `FINAL_RELEASE_SCREENSHOTS/` across `compact-mobile/`, `mobile/`, `tablet/`, `desktop/`, `light/`, and `dark/`.
- [ ] Configure GitHub repository remote & GitHub Pages deployment (serving `dist/`).
- [ ] Optional workspace cleanup before git commit (exclude temporary local captures/scripts/reports per `.gitignore` if keeping commit history minimal).
