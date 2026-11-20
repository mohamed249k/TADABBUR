# تَدَبُّر | TADABBUR
## Future Android Native Preparation & Architectural Readiness
### Phase 4 Deliverable (Documentation Only)

**Project**: تَدَبُّر | TADABBUR — Verified Conversational Quranic Assistant  
**Date**: November 2026  
**Auditor**: Senior Mobile Systems Architect  
**Status**: ARCHITECTURAL ROADMAP READY (Phase 4 Specification)  

---

> [!NOTE]
> **Scope Confirmation**: This document is a strategic technical design specification for future development. No Android or mobile framework code has been introduced into the web release.

---

### 1. Architectural Portability Analysis

Tadabbur was engineered with strict separation of concerns following Clean Architecture principles. The core business logic is completely isolated from browser-specific DOM APIs, enabling seamless reuse in a future Android application.

```
┌─────────────────────────────────────────────────────────────┐
│             100% Reusable Core Logic (Platform-Agnostic)    │
│  - Domain Models (AyahRecord, SurahMetadata, ChatMessage)   │
│  - Search Normalizer (NFKD, Tashkeel removal, Numerals)     │
│  - Deterministic Search Parser (Alias & coordinate parser)  │
│  - QuranRetrievalEngine (Bounds validation & result builder)│
│  - ConversationalEngine (Intent routing & famous passages)  │
│  - Canonical Invariant Rules (114 Surahs, 6,236 Ayahs)      │
└──────────────────────────────┬──────────────────────────────┘
                               │
            ┌──────────────────┴──────────────────┐
            ▼                                     ▼
┌─────────────────────────────┐       ┌─────────────────────────────┐
│       Web Environment       │       │    Future Android Platform  │
│  - IndexedDB Persistence    │       │  - SQLite / Room Database   │
│  - Service Worker Cache     │       │  - APK Bundled Assets       │
│  - React DOM Webpack/Vite   │       │  - Capacitor / Native Shell │
└─────────────────────────────┘       └─────────────────────────────┘
```

---

### 2. Storage Adapter Adaptation: IndexedDB to SQLite

In the web application, persistence is abstracted behind clean TypeScript interfaces in `src/domain/repositories.ts`:

- `IQuranRepository`
- `IConversationRepository`
- `IFavoritesRepository`
- `ISettingsRepository`

For Android, these interfaces will simply be backed by **SQLite** rather than IndexedDB:

#### 2.1 Proposed SQLite Schema
```sql
-- 1. Surahs Metadata
CREATE TABLE surahs (
    id INTEGER PRIMARY KEY,
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    total_verses INTEGER NOT NULL,
    revelation_type TEXT NOT NULL
);

-- 2. Ayahs Scripture
CREATE TABLE ayahs (
    id INTEGER PRIMARY KEY,
    surah_id INTEGER NOT NULL,
    verse_number INTEGER NOT NULL,
    text_uthmani TEXT NOT NULL,
    text_clean TEXT NOT NULL,
    FOREIGN KEY(surah_id) REFERENCES surahs(id)
);
CREATE INDEX idx_ayahs_surah_verse ON ayahs(surah_id, verse_number);
CREATE INDEX idx_ayahs_clean_text ON ayahs(text_clean);

-- 3. Conversations & Messages
CREATE TABLE conversations (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    messages_json TEXT NOT NULL
);

-- 4. Bookmarks / Favorites
CREATE TABLE favorites (
    id TEXT PRIMARY KEY, -- e.g. "2:255"
    surah_id INTEGER NOT NULL,
    verse_number INTEGER NOT NULL,
    surah_name_ar TEXT NOT NULL,
    surah_name_en TEXT NOT NULL,
    text_uthmani TEXT NOT NULL,
    created_at INTEGER NOT NULL
);
```

#### 2.2 Pre-Populated SQLite Database
Unlike the web version which seeds IndexedDB upon the first visit, the Android application can bundle a **pre-populated SQLite database file** directly within the APK's `assets/` directory. This completely eliminates the first-run seeding step, allowing the Android app to launch in under 200ms on first open.

---

### 3. Recommended Mobile Framework Options

#### Option A: Capacitor (Recommended for Rapid High-Fidelity Delivery)
- **Why**: Allows wrapping the existing React 18, TypeScript, and CSS design system into a native Android WebView app with near-zero code rewrite.
- **Plugins**:
  - `@capacitor-community/sqlite`: Replaces IndexedDB with native SQLite.
  - `@capacitor/clipboard`: Native clipboard access.
  - `@capacitor/status-bar`: Theming the Android status bar in deep emerald (`#0f3d3e`).
- **Code Reuse**: ~95% of existing presentation and core logic code.

#### Option B: React Native / Native Kotlin (Jetpack Compose)
- **Why**: Maximum native performance and native Android widget integration.
- **Code Reuse**: Reuses 100% of TypeScript domain and core retrieval logic; requires rewriting presentation components in Jetpack Compose or React Native views.

---

### 4. Platform-Specific Android Capabilities to Explore in Phase 5

1. **Homescreen Widgets**: "آية اليوم" (Daily Contemplation Verse) widget displayed directly on the Android home screen.
2. **Native Quranic Audio Recitations**: Offline audio playback utilizing Android ExoPlayer with background playback service.
3. **Android System Sharing**: Native Android share sheet with formatted Ayah scripture cards.
4. **Offline Font Assets**: Bundling `Amiri Quran` and `Cairo` inside Android `res/font/`.

---

### 5. Prerequisites Before Commencing Android Development

1. Completion and sign-off of Web Phase 4.
2. Deployment of the static web application to GitHub Pages.
3. Android Studio (Ladybug or Hedgehog) setup with Android SDK 34+.
4. Verification of SQLite indexing performance on mid-range Android test hardware.
