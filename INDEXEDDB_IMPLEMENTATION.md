# تَدَبُّر | TADABBUR
## IndexedDB Implementation & Browser Storage Specification

**Document Version**: 1.0.0  
**Phase**: Phase 2 — Data Ingestion & Offline Retrieval Engine  
**Storage Architecture**: Native W3C IndexedDB API with Safe Staged Transactions  

---

### 1. Storage Architecture Overview

Tadabbur uses browser **IndexedDB** as its primary client-side persistence engine. Unlike `localStorage`, which is capped at ~5MB and blocks the main thread with synchronous operations, IndexedDB provides:
1. Multi-megabyte asynchronous transactional storage capable of holding all 6,236 Ayahs and future classical exegesis datasets.
2. Structured indexing for fast composite coordinate queries (e.g. `[surahId, verseNumber]`).
3. Complete offline availability independent of network connectivity.

---

### 2. Object Stores & Index Topology

The database name is `tadabbur_database` (version `1`). It comprises 9 dedicated object stores:

```mermaid
erDiagram
    SURAHS ||--o{ AYAHS : contains
    TAFSIR_SOURCES ||--o{ TAFSIR_ENTRIES : contains
    DATA_PACKAGES ||--o| TAFSIR_SOURCES : installs

    SURAHS {
        int id PK "1 - 114"
        string nameAr "Canonical Arabic name"
        string nameEn "Transliterated name"
        int totalVerses "Verse count"
        string revelationType "Meccan/Medinan"
    }

    AYAHS {
        int id PK "1 - 6236 global index"
        int surahId FK "1 - 114"
        int verseNumber "1 - N"
        string textUthmani "Immutable canonical text"
        string textClean "Normalized search text"
        boolean hasBismillahPrefix "Prefix flag"
        string verseTextWithoutBismillah "Derived text"
    }

    TAFSIR_SOURCES {
        string id PK "e.g. ibn-kathir"
        string nameAr "Classical book title"
        string authorAr "Scholar name"
        string licenseType "License designation"
        boolean isInstalled "Installed status"
    }

    TAFSIR_ENTRIES {
        string id PK "sourceId:surah:from_to"
        string sourceId FK "Source slug"
        int surahId FK "Surah number"
        int fromAyah "Start verse (inclusive)"
        int toAyah "End verse (inclusive)"
        string textContent "Verbatim exegesis"
    }

    DATABASE_METADATA {
        string key PK "e.g. quran_seeded"
        any value "Metadata value"
        int updatedAt "Unix timestamp"
    }
```

#### Detailed Object Stores & Indexes:

| Object Store | Key Path | Secondary Indexes | Description |
| :--- | :--- | :--- | :--- |
| `surahs` | `id` | `by_name_ar`<br>`by_name_en` | Metadata for 114 Surahs. |
| `ayahs` | `id` | `by_surahId`: `surahId`<br>`by_verseNumber`: `verseNumber`<br>`by_surah_verse`: `[surahId, verseNumber]` (UNIQUE)<br>`by_clean_text`: `textClean` | All 6,236 canonical verses with immutable Uthmani text and search text. |
| `tafsir_sources` | `id` | - | Scholarly sources metadata, attribution, and license status. |
| `tafsir_entries` | `id` | `by_source_surah`: `[sourceId, surahId]`<br>`by_source_range`: `[sourceId, surahId, fromAyah, toAyah]` | Exegesis passages with range support (`fromAyah` to `toAyah`). |
| `data_packages` | `packageId` | `by_status`: `validationStatus` | Package catalog and installation records. |
| `user_settings` | `key` | - | User preferences (active source, font scale). |
| `favorites` | `id` | `by_surah`: `surahId` | User bookmarked verses. |
| `search_history` | `id` (autoIncrement) | - | Recent local search queries. |
| `database_metadata` | `key` | - | Seeding status, checksums, and version tracking. |

---

### 3. Safe Staged Import Architecture

A critical reliability mandate is that a failed import must **never leave the database corrupted or in a half-populated state**.

#### Staged Seeding Lifecycle (`src/infrastructure/database/importSafety.ts`):
1. **Idempotence Check**:
   Before initiating writes, the engine queries `database_metadata.quran_seeded` and `database_metadata.canonical_sha256`. If the database is already seeded with matching SHA-256, the entire write cycle is bypassed immediately.
2. **Pre-Import Invariant Validation**:
   The engine validates that the payload contains exactly 114 Surahs and 6,236 Ayahs. If any invariant fails, zero database writes are attempted.
3. **Stage 1: Surah Insertion**:
   All 114 Surahs are inserted within a single atomic readwrite transaction.
4. **Stage 2: Chunked Ayah Insertion**:
   Ayahs are committed in discrete transactional batches of 500 records. This prevents memory spikes and allows progress reporting without locking the browser's UI thread.
5. **Stage 3: Metadata Sealing**:
   The `quran_seeded: true` flag and cryptographic checksum are written only after all 6,236 Ayahs have committed successfully. If any batch fails (e.g. `QuotaExceededError`), the metadata flag is never set, and subsequent queries gracefully report `DATABASE_NOT_INITIALIZED`.

---

### 4. Repository Implementation & Multi-Verse Range Resolution

#### `IndexedDBQuranRepository` (`src/infrastructure/repositories/IndexedDBQuranRepository.ts`):
- `getAllSurahs()`: Retrieves all 114 Surahs sorted by ID.
- `getSurahMetadata(surahNumber)`: Direct primary key lookup ($O(1)$).
- `getAyah(surahNumber, verseNumber)`: Compound index lookup on `by_surah_verse` ($O(1)$).
- `getAyahsRange(surahNumber, fromVerse, toVerse)`: Bound range scan using `IDBKeyRange.bound([surahNumber, min], [surahNumber, max])`.
- `getAyahsList(surahNumber, verseNumbers)`: Discrete multi-verse lookup executed in a single readonly transaction.

#### `IndexedDBTafsirRepository` (`src/infrastructure/repositories/TafsirRepository.ts`):
- Implements cursor-based range resolution for grouped classical commentaries:
  ```typescript
  const keyRange = IDBKeyRange.only([sourceId, surahNumber]);
  const req = index.openCursor(keyRange);
  // Iterates until entry.fromAyah <= target && entry.toAyah >= target
  ```
- **Explicit Unavailable State**: Returns `null` if no commentary spans the requested verse. Never fabricates text or borrows adjacent commentary.

---

### 5. Storage Quota & Eviction Handling

- **Best-Effort Persistence**: On initial app load, the system requests non-evictable storage via `navigator.storage.persist()`.
- **Quota Error Handling**: If storage is exhausted, transactions catch `QuotaExceededError` and emit a user-friendly error message advising the user to clear unused browser storage.
