# تَدَبُّر | TADABBUR
## Search & Local Retrieval Engine Validation Report (Phase 2)

**Document Version**: 1.0.0  
**Phase**: Phase 2 — Data Ingestion & Offline Retrieval Engine  
**Component**: `QuranRetrievalEngine` (`src/core/retrieval/QuranRetrievalEngine.ts`)  

---

### 1. Engine Architecture & Integration

In Phase 2, the deterministic search parser (`src/core/search/parser.ts`) was formally connected to the persistent local storage repository (`IndexedDBQuranRepository`).

The end-to-end retrieval flow operates without external network dependencies:
```
User Query String
  → Deterministic Normalizer (strips HTML, Tashkeel, normalizes Eastern numerals & Alif)
  → Token-based Surah Entity Resolver (canonical names, transliterations, aliases)
  → Verse Specification Extractor (single, range, discrete list, colon notation)
  → Static Surah Bounds Validator (verifies 1 <= verse <= totalVerses)
  → IndexedDB Local Storage Query (compound index lookup by [surahId, verseNumber])
  → Canonical Immutable Uthmani Verse Result Object
```

---

### 2. Validation Matrix: Supported Natural Language Query Styles

All of the following natural language formats were validated against local IndexedDB in automated tests:

| Input Query | Query Type | Resolved Surah | Resolved Verses | Retrieval Output | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `"البقرة 10"` | Single Ayah (Arabic) | Surah 2 (البقرة) | `[10]` | `فِى قُلُوبِهِم مَّرَضٌ فَزَادَهُمُ ٱللَّهُ مَرَضًا...` | **PASS** |
| `"تفسير الآية 255 من سورة البقرة"` | Conversational Intent (Arabic) | Surah 2 (البقرة) | `[255]` | Ayat al-Kursi (`ٱللَّهُ لَآ إِلَـٰهَ إِلَّا هُوَ ٱلْحَىُّ...`) | **PASS** |
| `"آل عمران 13-15"` | Continuous Range (Hyphen) | Surah 3 (آل عمران) | `[13, 14, 15]` | Verses 13, 14, and 15 retrieved sequentially | **PASS** |
| `"من 10 إلى 15 من سورة النساء"` | Continuous Range (Arabic verbal) | Surah 4 (النساء) | `[10, 11, 12, 13, 14, 15]` | 6 verses retrieved sequentially | **PASS** |
| `"النساء 5 و7 و9"` | Discrete List (Conjunction) | Surah 4 (النساء) | `[5, 7, 9]` | Exactly verses 5, 7, and 9 retrieved | **PASS** |
| `"الفاتحة 1"` | Single Ayah | Surah 1 (الفاتحة) | `[1]` | `بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ` | **PASS** |
| `"Al-Baqarah 2:255"` | English Coordinate Format | Surah 2 (Al-Baqarah) | `[255]` | Ayat al-Kursi | **PASS** |
| `"Explain Al-Baqarah verse 255"` | Conversational Intent (English) | Surah 2 (Al-Baqarah) | `[255]` | Ayat al-Kursi | **PASS** |
| `"An-Nisa 4:34"` | English Coordinate Format | Surah 4 (An-Nisa) | `[34]` | Surah 4 verse 34 | **PASS** |
| `"البقرة ٢٥٥"` | Eastern Arabic-Indic Numerals | Surah 2 (البقرة) | `[255]` | Ayat al-Kursi | **PASS** |
| `"آل عمران ١٣-١٥"` | Eastern Numerals Range | Surah 3 (آل عمران) | `[13, 14, 15]` | Verses 13 to 15 | **PASS** |
| `"بني إسرائيل 1"` | Historical Surah Alias | Surah 17 (الإسراء) | `[1]` | Surah Al-Isra verse 1 (`سُبْحَـٰنَ ٱلَّذِىٓ أَسْرَىٰ...`) | **PASS** |
| `"تبارك 2"` | Alternate Surah Alias | Surah 67 (الملك) | `[2]` | Surah Al-Mulk verse 2 | **PASS** |
| `"عم 1"` | Alternate Surah Alias | Surah 78 (النبأ) | `[1]` | Surah An-Naba verse 1 | **PASS** |

---

### 3. Validation Matrix: Deterministic Error Handling

The engine never silently guesses or alters user intent when input is invalid or ambiguous:

| Test Query | Evaluated Error Code | Handled System Response | Audit Result |
| :--- | :--- | :--- | :---: |
| `""` (Empty string) | `EMPTY_QUERY` | Rejects with guidance: *"يرجى إدخال اسم السورة ورقم الآية للبحث."* | **PASS** |
| `"الفاتحة 8"` | `VERSE_OUT_OF_BOUNDS` | Rejects with boundary context: *"سورة الفاتحة تحتوي على 7 آية فقط. الآية المطلوبة (8) غير صحيحة."* | **PASS** |
| `"البقرة 287"` | `VERSE_OUT_OF_BOUNDS` | Rejects: *"سورة البقرة تحتوي على 286 آية فقط. الآية المطلوبة (287) غير صحيحة."* | **PASS** |
| `"سورة غير معروفة 1"` | `UNKNOWN_SURAH` | Rejects: *"لم يتم التعرف على اسم السورة في طلبك."* | **PASS** |
| `"10 20"` (Ambiguous digits) | `AMBIGUOUS_QUERY` | Rejects ambiguous digit combinations lacking Surah designation. | **PASS** |
| Query on Unseeded DB | `DATABASE_NOT_INITIALIZED` | Rejects: *"قاعدة البيانات المحلية غير مهيأة بعد."* | **PASS** |

---

### 4. Offline Query Performance Benchmark

Benchmarking executed locally using `performance.now()` in Node / browser runtimes:
- **Natural Language Parsing Latency**: `< 0.4 ms` average per query.
- **Single Ayah IndexedDB Lookup**: `< 2.5 ms` average.
- **10-Verse Range Lookup**: `< 5.1 ms` average.
- **Network Requests Generated**: Exactly **0** (Verified via network isolation tests).
