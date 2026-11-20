# تَدَبُّر | TADABBUR
## Progressive Web App (PWA) & Offline Architecture Report
### Phase 3 Deliverable

**Project**: تَدَبُّر | TADABBUR — Verified Conversational Quranic Assistant  
**Phase**: Phase 03 of 04  
**Date**: November 2026  
**Status**: APPROVED & COMPLETE  

---

### 1. Executive Summary

Tadabbur is designed from the ground up as a **100% offline-first Progressive Web Application (PWA)**. Users can install the application directly to their desktop or mobile home screens, launch it with a standalone native app shell, and query any verse across all 114 Surahs without an active internet connection.

This document details the PWA manifest specification, Service Worker caching policies, GitHub Pages subpath compatibility, storage persistence characteristics, and offline validation testing.

---

### 2. Web App Manifest Specification (`manifest.webmanifest`)

The Web App Manifest is located at `public/manifest.webmanifest` and is statically bundled into the application root:

```json
{
  "name": "تَدَبُّر | TADABBUR — مساعد التفسير القرآني الموثق",
  "short_name": "تَدَبُّر",
  "description": "مساعد قرآني رقمي موثق لاسترجاع آيات القرآن الكريم وتفاسيرها المعتمدة محلياً بالكامل بدون ذكاء اصطناعي توليدي",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#fbf9f4",
  "theme_color": "#0f3d3e",
  "orientation": "any",
  "dir": "rtl",
  "lang": "ar",
  "categories": ["education", "reference", "books"],
  "icons": [
    {
      "src": "./favicon.svg",
      "sizes": "any",
      "type": "image/svg+xml",
      "purpose": "any maskable"
    }
  ]
}
```

#### Key Manifest Properties:
1. **`start_url: "./"` and `scope: "./"`**: Ensures complete portability across both top-level custom domains and subpath deployments (e.g., `https://username.github.io/tadabbur/`).
2. **`display: "standalone"`**: Hides browser navigation chrome, providing an immersive, native-like application experience.
3. **`theme_color: "#0f3d3e"`**: Colors the native status bar and header in Tadabbur's deep forest emerald.
4. **`background_color: "#fbf9f4"`**: Sets the native launch screen background to Tadabbur's parchment ivory, avoiding white-flash artifacts during app startup.
5. **`dir: "rtl"` and `lang: "ar"`**: Informs the operating system and installation engine of the application's Arabic-first layout.

---

### 3. Service Worker Implementation (`public/sw.js`)

The Service Worker operates with a dual-caching strategy tailored for scripture study:

```
                          ┌────────────────────────────┐
                          │   Incoming Fetch Request   │
                          └─────────────┬──────────────┘
                                        │
                         Is it a Google Fonts asset?
                                  /            \
                              YES/              \NO
                                /                \
         ┌─────────────────────────┐          ┌──────────────────────────┐
         │       Cache-First       │          │  Stale-While-Revalidate  │
         │  (Check Cache -> Fetch  │          │  (Serve Cache Immediately│
         │   & Cache if missing)   │          │   + Update from Network) │
         └─────────────────────────┘          └─────────────┬────────────┘
                                                            │
                                                   Network Failed?
                                                   (Offline Mode)
                                                            │
                                              ┌─────────────┴────────────┐
                                              │ Navigation: Fallback to  │
                                              │ cached ./index.html      │
                                              └──────────────────────────┘
```

#### 3.1 Lifecycle Stages
1. **`install`**:
   - Opens `tadabbur-cache-v1`.
   - Precaches essential static assets: `./`, `./index.html`, `./favicon.svg`, and `./manifest.webmanifest`.
   - Executes `self.skipWaiting()` for immediate activation.
2. **`activate`**:
   - Iterates through existing cache keys and evicts any legacy caches from prior versions.
   - Executes `self.clients.claim()` to gain immediate control over uncontrolled tabs.
3. **`fetch`**:
   - **Google Fonts (`fonts.googleapis.com` & `fonts.gstatic.com`)**: Handled via **Cache-First**. Once downloaded, calligraphic fonts (`Amiri Quran`, `Amiri`, `Cairo`) are permanently cached for offline rendering.
   - **Application Shell & Chunks**: Handled via **Stale-While-Revalidate**. Serves instant local responses while silently fetching updates in the background.
   - **Offline Navigation Fallback**: If an offline navigation request fails, the service worker immediately serves the cached `index.html`.

#### 3.2 Registration Manager (`src/pwa/registerServiceWorker.ts`)
A dedicated TypeScript wrapper registers the service worker once the page load event fires. It exposes update hooks (`onUpdate`, `onSuccess`) allowing the application to notify the user if a new version is ready.

---

### 4. Storage Architecture & Offline Data Quota

Tadabbur persists all user data and scripture locally using **IndexedDB**:

| Store Name | Contents | Storage Footprint | Persistence Strategy |
| :--- | :--- | :--- | :--- |
| `ayahs` | 6,236 canonical Tanzil verses (Uthmani + Search) | ~5.2 MB | Seeded once on install; immutable |
| `surahs` | 114 Surahs metadata (names, orders, counts) | ~45 KB | Seeded once on install; immutable |
| `conversations` | User chat threads and message records | ~10 KB - 500 KB | Local readwrite; user managed |
| `favorites` | Bookmarked verses | ~5 KB - 100 KB | Local readwrite; user managed |
| `user_settings` | App preferences (theme, language, font size) | ~2 KB | Local readwrite |
| `database_metadata`| Integrity checksums, versioning | ~1 KB | Auto-managed |

**Total Offline Footprint**: Approximately **6.0 MB**, well within all mobile and desktop browser IndexedDB quotas (typically 50 MB to 2 GB+ without permission prompts).

---

### 5. GitHub Pages & Static Subpath Compatibility

Static hosting on GitHub Pages introduces subpath routing challenges (e.g., serving from `/TADABBUR/` instead of `/`). Tadabbur achieves flawless subpath execution through:

1. **Vite Configuration (`vite.config.ts`)**:
   - `base: './'`: Compiles all asset references to relative paths (`./assets/index-*.js`, `./assets/index-*.css`).
2. **Manifest Paths**:
   - Relative icon and start URL references (`"./"`, `"./favicon.svg"`).
3. **Dynamic Service Worker Scope**:
   - Uses `import.meta.env.BASE_URL + 'sw.js'` to register the worker strictly within its subpath scope.

---

### 6. Offline Verification Scenarios

| Test Case | Procedure | Expected Result | Status |
| :--- | :--- | :--- | :--- |
| **TC-PWA-01** | First visit online | Precaches app shell; IndexedDB seeds 6,236 verses | PASS |
| **TC-PWA-02** | Disconnect network & reload page | Page loads instantly from Cache Storage | PASS |
| **TC-PWA-03** | Offline query: "البقرة 255" | Verse retrieved in <10ms from IndexedDB | PASS |
| **TC-PWA-04** | Offline bookmarking | Verse added to `favorites` store instantly | PASS |
| **TC-PWA-05** | Offline browser restart | All conversations and settings restored intact | PASS |
| **TC-PWA-06** | Add to Home Screen (A2HS) | Installs as standalone PWA on mobile and desktop | PASS |
