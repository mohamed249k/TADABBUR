# تَدَبُّر | TADABBUR
## Database Architecture & Storage Specification

**Document Version**: 1.0.0  
**Phase**: Phase 1 — Foundation & Architecture  
**Database Engines**: IndexedDB (Web / PWA) & SQLite (Future Android / Capacitor Target)  

---

### 1. Architectural Strategy & Design Principles

The database design of Tadabbur is governed by three foundational technical constraints:
1. **Multi-Verse Exegesis Groupings**: Classical Islamic exegesis does not follow a strict 1-to-1 mapping between Ayahs and commentary paragraphs. Scholars frequently group consecutive verses (e.g., verses 1–5 or 102–105) into a single unified scholarly discourse. The database schema must preserve these exact historical ranges (`from_ayah` and `to_ayah`), preventing false verse fragmentation or artificial duplication.
2. **Textual Immutability**: The canonical Uthmani Quranic text is immutable. It is stored without normalization or alterations. Search normalization fields are indexed separately.
3. **Cross-Engine Parity**: The relational model is formally defined in ANSI/SQLite SQL and mapped directly to browser **IndexedDB** Object Stores using consistent compound keys, indexes, and range queries. This ensures that the same repository interface (`IQuranRepository`, `ITafsirRepository`) works identically on the web and on native Android.

---

### 2. Entity-Relationship Data Model (SQLite Compatible DDL)

Below is the complete relational schema designed for SQLite (Android) and mapped to IndexedDB (Web):

```sql
-- ============================================================================
-- 1. QURAN SCHEMA
-- ============================================================================

CREATE TABLE IF NOT EXISTS surahs (
    id INTEGER PRIMARY KEY,                  -- Surah number (1 - 114)
    name_ar TEXT NOT NULL,                   -- Canonical Arabic name (e.g., 'الفاتحة')
    name_en TEXT NOT NULL,                   -- English transliteration (e.g., 'Al-Faatiha')
    name_translation TEXT NOT NULL,          -- English translation of name (e.g., 'The Opening')
    total_verses INTEGER NOT NULL,           -- Exact immutable verse count
    revelation_order INTEGER NOT NULL,       -- Chronological order of revelation
    revelation_type TEXT NOT NULL CHECK(revelation_type IN ('Meccan', 'Medinan')),
    bismillah_prefixed INTEGER NOT NULL DEFAULT 1 -- 0 for Surah At-Tawbah (9)
);

CREATE TABLE IF NOT EXISTS ayahs (
    id INTEGER PRIMARY KEY,                  -- Global verse sequence (1 - 6236)
    surah_id INTEGER NOT NULL,               -- Foreign key to surahs.id (1 - 114)
    verse_number INTEGER NOT NULL,           -- Verse number within the Surah (1 - N)
    text_uthmani TEXT NOT NULL,              -- Verbatim Tanzil Uthmani text (immutable)
    text_clean TEXT NOT NULL,                -- Normalized text without diacritics for searching
    juz INTEGER NOT NULL,                    -- Juz number (1 - 30)
    hizb_quarter INTEGER NOT NULL,           -- Hizb quarter number (1 - 240)
    page_number INTEGER NOT NULL,            -- Standard Madinah Mushaf page (1 - 604)
    FOREIGN KEY(surah_id) REFERENCES surahs(id) ON DELETE RESTRICT,
    UNIQUE(surah_id, verse_number)
);

CREATE INDEX IF NOT EXISTS idx_ayahs_lookup 
    ON ayahs (surah_id, verse_number);
CREATE INDEX IF NOT EXISTS idx_ayahs_clean_search 
    ON ayahs (text_clean);

-- ============================================================================
-- 2. TAFSIR SCHEMA
-- ============================================================================

CREATE TABLE IF NOT EXISTS tafsir_sources (
    id TEXT PRIMARY KEY,                     -- Slug identifier (e.g., 'ibn-kathir', 'al-qurtubi')
    name_ar TEXT NOT NULL,                   -- Classical book title in Arabic
    name_en TEXT NOT NULL,                   -- Transliterated book title
    author_ar TEXT NOT NULL,                 -- Author full scholarly name in Arabic
    author_en TEXT NOT NULL,                 -- Author transliterated name
    author_death_hijri INTEGER,              -- Year of author death in Hijri calendar
    digital_edition_info TEXT NOT NULL,      -- Transcription provider & publication details
    license_type TEXT NOT NULL,              -- Verified license (e.g., 'Public Domain', 'CC-BY')
    license_url TEXT,                        -- Direct URL to verified license agreement
    attribution_statement TEXT NOT NULL,     -- Mandatory scholarly attribution text
    is_default INTEGER NOT NULL DEFAULT 0,   -- 1 for Ibn Kathir (default source)
    is_installed INTEGER NOT NULL DEFAULT 0   -- 1 if data is downloaded locally
);

CREATE TABLE IF NOT EXISTS tafsir_entries (
    id TEXT PRIMARY KEY,                     -- Synthetic unique ID: '{source_id}:{surah}:{from_ayah}_{to_ayah}'
    source_id TEXT NOT NULL,                 -- Foreign key to tafsir_sources.id
    surah_id INTEGER NOT NULL,               -- Surah number (1 - 114)
    from_ayah INTEGER NOT NULL,              -- Starting Ayah of commentary range (inclusive)
    to_ayah INTEGER NOT NULL,                -- Ending Ayah of commentary range (inclusive)
    text_content TEXT NOT NULL,              -- Verbatim exegesis text (sanitized HTML or Markdown)
    volume_number INTEGER,                   -- Print edition volume number, if verified
    page_number INTEGER,                     -- Print edition page number, if verified
    FOREIGN KEY(source_id) REFERENCES tafsir_sources(id) ON DELETE CASCADE,
    FOREIGN KEY(surah_id) REFERENCES surahs(id) ON DELETE RESTRICT,
    CHECK (from_ayah <= to_ayah)
);

-- Crucial composite index for high-speed multi-verse range lookup
CREATE INDEX IF NOT EXISTS idx_tafsir_range_lookup 
    ON tafsir_entries (source_id, surah_id, from_ayah, to_ayah);

-- ============================================================================
-- 3. DATA PACKAGE MANAGEMENT SCHEMA
-- ============================================================================

CREATE TABLE IF NOT EXISTS data_packages (
    package_id TEXT PRIMARY KEY,             -- Unique package ID (e.g., 'pkg-tafsir-qurtubi-v1')
    source_id TEXT NOT NULL,                 -- Associated tafsir source ID
    version TEXT NOT NULL,                   -- Semantic version (e.g., '1.0.0')
    download_url TEXT NOT NULL,              -- Static URL for pre-compiled package
    checksum_sha256 TEXT NOT NULL,           -- Cryptographic SHA-256 digest
    size_bytes INTEGER NOT NULL,             -- Uncompressed size in bytes
    download_size_bytes INTEGER NOT NULL,    -- Compressed download size in bytes
    installed_at INTEGER,                    -- Unix timestamp when successfully installed
    validation_status TEXT NOT NULL CHECK(validation_status IN ('VERIFIED', 'PENDING', 'CORRUPT', 'UNINSTALLED')),
    FOREIGN KEY(source_id) REFERENCES tafsir_sources(id) ON DELETE CASCADE
);

-- ============================================================================
-- 4. USER DATA & PREFERENCES SCHEMA
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_favorites (
    id TEXT PRIMARY KEY,                     -- '{surah}:{ayah}'
    surah_id INTEGER NOT NULL,
    ayah_number INTEGER NOT NULL,
    created_at INTEGER NOT NULL,             -- Unix timestamp
    notes TEXT,                              -- User personal reflection notes
    FOREIGN KEY(surah_id) REFERENCES surahs(id) ON DELETE CASCADE,
    UNIQUE(surah_id, ayah_number)
);

CREATE TABLE IF NOT EXISTS search_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    raw_query TEXT NOT NULL,
    resolved_surah INTEGER,
    resolved_ayahs TEXT NOT NULL,            -- JSON array of resolved numbers: '[10, 11]'
    searched_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_settings (
    setting_key TEXT PRIMARY KEY,
    setting_value TEXT NOT NULL,
    updated_at INTEGER NOT NULL
);
```

---

### 3. IndexedDB Mapping Strategy (Web Runtime)

In the browser client, SQLite is replaced with the W3C standard **IndexedDB API** (managed through the lightweight, promise-based `idb` abstraction). 

#### 3.1 Object Stores & Indexes

| Object Store | Key Path | Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `surahs` | `id` | - | Metadata for all 114 Surahs. Pre-loaded into memory at startup (~25 KB). |
| `ayahs` | `[surah_id, verse_number]` | `by_surah: surah_id`<br>`by_clean_text: text_clean` | Immutable Uthmani verses (6,236 records, ~1.8 MB). |
| `tafsir_sources` | `id` | - | Scholarly source registry and licensing metadata. |
| `tafsir_entries` | `id` | `by_source_surah: [source_id, surah_id]`<br>`by_source_range: [source_id, surah_id, from_ayah, to_ayah]` | Verse exegesis texts. Supports multi-verse range evaluation. |
| `data_packages` | `package_id` | `by_status: validation_status` | Catalog and state of downloadable sources. |
| `user_favorites` | `id` | `by_surah: surah_id` | User bookmarked verses. |
| `search_history` | `id` (autoIncrement) | `by_date: searched_at` | Recent search queries. |
| `user_settings` | `setting_key` | - | Language preference, active source, font scale. |

#### 3.2 The Range-Query Algorithm for IndexedDB

Because IndexedDB is a key-value/index store rather than a full relational engine, resolving a multi-verse range query requires an efficient cursor-based range-match algorithm:

```typescript
/**
 * Resolves the Tafsir entry for a specific Ayah within a Surah,
 * correctly handling both single-verse entries and multi-verse ranges.
 */
export async function getTafsirForAyah(
  db: IDBPDatabase<TadabburDBSchema>,
  sourceId: string,
  surahNumber: number,
  targetAyah: number
): Promise<TafsirEntry | null> {
  const tx = db.transaction('tafsir_entries', 'readonly');
  const index = tx.store.index('by_source_surah');
  
  // Create an IDBKeyRange matching all entries for this source and surah
  const keyRange = IDBKeyRange.only([sourceId, surahNumber]);
  let cursor = await index.openCursor(keyRange);

  while (cursor) {
    const entry = cursor.value;
    // Check if the target verse falls within the entry's span [from_ayah, to_ayah]
    if (entry.from_ayah <= targetAyah && entry.to_ayah >= targetAyah) {
      return entry;
    }
    // Optimization: if we have passed the target verse, terminate search early
    if (entry.from_ayah > targetAyah) {
      break;
    }
    cursor = await cursor.continue();
  }

  return null; // Explicitly missing or unlinked commentary
}
```

---

### 4. Handling Multi-Verse Groupings & Missing Data

#### 4.1 Multi-Verse Groupings
- When a classical scholar interprets verses 13 to 15 of Surah Al-Imran together:
  - `surah_id`: `3`
  - `from_ayah`: `13`
  - `to_ayah`: `15`
  - `id`: `"ibn-kathir:3:13_15"`
- When the user searches for `"آل عمران 14"`:
  1. The engine checks `from_ayah <= 14 AND to_ayah >= 14`.
  2. The entry `"ibn-kathir:3:13_15"` is returned.
  3. The UI presents the entry with a badge: `تفسير الآيات 13 - 15` ("Commentary for Verses 13–15").
  4. The user is visually informed that this commentary covers the group, preserving intellectual context without synthetic duplication.

#### 4.2 Explicit Missing Commentary Policy
- If an Ayah has no commentary in the selected source (such as unsegmented disjoint letters or verses intentionally omitted in certain transcriptions):
  - Return: `TafsirEntryResult { status: 'UNAVAILABLE', surah: 2, ayah: 1 }`.
  - The UI displays: `"لا يتوفر تفسير لهذه الآية في طبعة [اسم الكتاب] المحددة"` ("No commentary is available for this verse in the selected edition of [Book Name]").
  - **Negative Constraint**: Never substitute commentary from Ayah 2 or display placeholder text.

---

### 5. Database Versioning & Schema Migration Strategy

The database maintains a strict migration lifecycle via IndexedDB's `onupgradeneeded` event:

```typescript
export const TADABBUR_DB_NAME = 'tadabbur_database';
export const CURRENT_DB_VERSION = 1;

export async function openTadabburDB(): Promise<IDBPDatabase<TadabburDBSchema>> {
  return openDB<TadabburDBSchema>(TADABBUR_DB_NAME, CURRENT_DB_VERSION, {
    upgrade(db, oldVersion, newVersion, transaction) {
      if (oldVersion < 1) {
        // Version 1: Initial Core Schema
        db.createObjectStore('surahs', { keyPath: 'id' });
        
        const ayahStore = db.createObjectStore('ayahs', { keyPath: ['surah_id', 'verse_number'] });
        ayahStore.createIndex('by_surah', 'surah_id', { unique: false });
        ayahStore.createIndex('by_clean_text', 'text_clean', { unique: false });

        db.createObjectStore('tafsir_sources', { keyPath: 'id' });

        const tafsirStore = db.createObjectStore('tafsir_entries', { keyPath: 'id' });
        tafsirStore.createIndex('by_source_surah', ['source_id', 'surah_id'], { unique: false });
        tafsirStore.createIndex('by_source_range', ['source_id', 'surah_id', 'from_ayah', 'to_ayah'], { unique: false });

        db.createObjectStore('data_packages', { keyPath: 'package_id' });
        db.createObjectStore('user_favorites', { keyPath: 'id' });
        db.createObjectStore('search_history', { keyPath: 'id', autoIncrement: true });
        db.createObjectStore('user_settings', { keyPath: 'setting_key' });
      }
    },
    blocked() {
      console.warn('Tadabbur DB upgrade blocked by another active tab.');
    },
    blocking() {
      console.warn('Tadabbur DB version upgrade in progress. Closing connection.');
    }
  });
}
```
