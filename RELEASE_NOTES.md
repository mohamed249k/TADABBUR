# TADABBUR | تَدَبُّر — Release Candidate Notes (Pre-Publication Gate)

**Release Candidate Date:** 2026-11-27  
**Target Platform:** Web & Offline PWA (Root Domain + GitHub Pages Subpath Ready)

---

## Highlights & Visual Refinement
- **Refined Dual Editorial Themes ("Fajr" Light & "Layl" Dark):**
  - **Light ("Fajr"):** Warm ivory parchment canvas (`#F8F6F0`), crisp pure reading surfaces (`#FFFFFF`), deep forest-emerald accents (`#174E3D`), brushed gold highlights (`#B48A3E`), subtle geometric 8-pointed star watermark, and warm footer accent divider.
  - **Dark ("Layl"):** Deep nocturnal emerald basalt palette (`#0B1512` canvas / `#13231D` surface / `#F4F1E8` scripture), separated foreground/button primary tokens (`#1C6B4F` filled CTAs with `#FFFFFF` crisp text achieving `6.43:1+` WCAG contrast), eliminating neon green text-on-bright-green button glare.
- **Scripture Presentation & Typography:**
  - Single ornamental Basmalah display per Surah banner (`Surahs 2–114` except `9`) flanked by brushed-gold Rub El-Hizb ornaments, without repeating Bismillah inside Verse 1 scripture cards or copied text.
  - Fixed mobile Quran font-size clamping (`<= 640px`), allowing Normal (`23.68px`), Large (`27.52px`), and X-Large (`32.32px`) Settings preferences to scale cleanly across Quran Browser, Tafsir Study, and Favorites.
  - Enhanced long-passage readability in Tafsir Study with sentence-boundary paragraph breaks and a lightweight reading progress indicator for long passages.
- **Responsive Mobile & Landscape Fit:**
  - Verified clean layout across **26 device viewports** (`320px` compact mobile through `1920px` desktop, including landscape mobile `844×390`).
  - Single-row balanced verse actions (`<= 480px`), full touch target compliance (`>= 44×44`), localized Arabic `ar-EG` date/time formatting across Favorites & Assistant, and smooth start-of-message scrolling in Chat.

## Functional, Accessibility & PWA Engineering Fixes
- **Reliable Offline Service Worker & GitHub Pages Subpath Support:**
  - Fixed a startup race where `registerServiceWorker.ts` only listened for `'load'` after React mount when `document.readyState` could already be `'complete'`. Service Worker now registers immediately when ready, achieving `swReady: true` and `swControlling: true`.
  - Replaced hardcoded root `/data/tafsir/...` paths with `import.meta.env.BASE_URL`-derived `resolveTafsirBaseUrl()`, preventing 404 failures under subpath deployments such as `/TADABBUR/`.
  - Upgraded `public/sw.js` navigation/JSON routing to Network-First with reliable offline fallback and added Vite `closeBundle` asset injection (`pwaPrecacheAssetsPlugin()`) so `dist/sw.js` precaches every built JS/CSS/font hash on first load.
  - Excluded JS source maps (`build.sourcemap: false`) from `dist/`.
- **Navigation, Persistence & Dialog Accessibility:**
  - Fixed a mount-effect race in `QuranBrowserView.tsx` so opening a saved Ayah from Favorites (e.g., `2:255`) reliably loads the target Ayah window and scrolls into focus instead of resetting to `1–10`.
  - Added IndexedDB `onversionchange` connection close handler to avoid multi-tab upgrade hangs.
  - Replaced blocking `window.confirm()` on Tafsir source removal with an inline two-step confirmation bar, upgraded drawer conversation items to semantic `<button>` controls, added `Escape`-to-close, body scroll locking, and focus restoration across dialogs and drawers.
- **Transparent Tafsir Quality & Empty States:**
  - Preserved strict per-record `SOURCE_VERIFIED` (Tier A) vs `STRUCTURALLY_CHECKED` (Tier B) badges and strict quarantine exclusion.
  - Empty states check actual alternate-source record availability before displaying switch actions (`109:1` switches only when verified; `99:1` shows no false switch CTA).

## Verification Scope Summary
- **Typecheck:** `0` TypeScript errors (`tsc --noEmit`).
- **Automated Tests:** `12/12` files, `114/114` tests passing (`vitest run`).
- **Headless Chrome CDP:** `26` viewports, Light/Dark contrast audit (`0` failures below `4.5:1`), full interactive E2E user flows, `/TADABBUR/` subpath serving (`0` 404 leaks), and real CDP offline reload (`offlineHydrated: true`, offline Tafsir Study & Assistant verified).
- **Evidence Package:** Organized viewport captures under `FINAL_RELEASE_SCREENSHOTS/` (`compact-mobile/`, `mobile/`, `tablet/`, `desktop/`, `light/`, `dark/`).
