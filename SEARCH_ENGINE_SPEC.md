# تَدَبُّر | TADABBUR
## Deterministic Search Engine & Input Parsing Specification

**Document Version**: 1.0.0  
**Phase**: Phase 1 — Foundation & Architecture  
**Component**: Core Search Resolution Engine (`src/core/search/`)  

---

### 1. Engine Objectives & Architectural Mandates

The Tadabbur search resolution engine is a **deterministic, rule-governed natural language parser**. It translates free-form user query strings into validated, unambiguous Quranic coordinates (`{ surahNumber: number, ayahs: number[] }`).

#### Strict Operational Mandates:
1. **Zero Generative / Stochastic Inference**: No probabilistic guessing, statistical language models, or fuzzy matching thresholds that could return the wrong Surah.
2. **Deterministic Error Rejection**: If a user query is ambiguous (e.g., `"2 3"` without indicating which is the Surah and which is the Ayah), the engine must reject the query with explicit clarification guidance rather than silently guessing.
3. **Strict Verse Boundary Enforcement**: The engine possesses full static knowledge of the 114 Surahs and their exact verse counts. A query requesting a verse number outside a Surah's boundaries (e.g., `"الفاتحة 10"`) is caught immediately at the parser level and rejected with a helpful explanatory error.

---

### 2. Multi-Stage Pipeline Architecture

The query parsing pipeline consists of five deterministic execution stages:

```mermaid
flowchart LR
    RawQuery["Raw User Input String"]
    --> S1["Stage 1: Normalizer & Numeral Converter"]
    --> S2["Stage 2: Tokenizer & Intent Stripper"]
    --> S3["Stage 3: Surah Entity Resolver"]
    --> S4["Stage 4: Verse Range & List Extractor"]
    --> S5["Stage 5: Boundary & Integrity Validator"]
    --> StructuredResult["Structured QueryDTO"]

    S3 -. Ambiguous Surah .-> ErrorHandler["Informative Clarification Error"]
    S5 -. Out of Bounds .-> ErrorHandler
```

---

### 3. Stage Details & Algorithmic Rules

#### Stage 1: Text Normalization & Numeral Unification
1. **Eastern Arabic-Indic Numeral Conversion**: Converts all Eastern Arabic numerals (`٠, ١, ٢, ٣, ٤, ٥, ٦, ٧, ٨, ٩`) to Western ASCII digits (`0-9`).
2. **Punctuation Normalization**: Unifies Arabic comma (`،`), semicolons (`؛`), colons (`:`), and hyphen variants (`-`, `–`, `—`, `ـ`).
3. **Arabic Orthographic Search Normalization**:
   - Strips all vowel diacritics / Tashkeel: Fathah, Dammah, Kasrah, Sukun, Shaddah, Tanween.
   - Unifies Alif variants: `[أ, إ, آ, ٱ]` $\rightarrow$ `ا`.
   - Unifies Taa Marbuta: `ة` $\rightarrow$ `ه` (for index matching only; canonical display is preserved).
   - Unifies Alif Maqsurah: `ى` $\rightarrow$ `ي`.
   - Strips decorative Tatweel/Kashida: `ـ`.
4. **Case Normalization**: Converts English input to lowercase and strips non-alphanumeric noise.

#### Stage 2: Intent Stripper (Stop-Word & Keyword Removal)
Filters out conversational prefixes and decorative keywords that users routinely enter:
- **Arabic Keywords Removed**:
  - `تفسير`, `معنى`, `شرح`, `سورة`, `سوره`, `آية`, `اية`, `آيات`, `ايات`, `رقم`, `من`, `في`, `عن`
- **English Keywords Removed**:
  - `tafsir`, `tafseer`, `explain`, `explanation`, `meaning`, `surah`, `sura`, `chapter`, `ayah`, `verse`, `verses`, `of`, `in`, `from`

#### Stage 3: Surah Entity Resolution
The engine resolves the Surah against a comprehensive static dictionary containing:
1. **Surah Number (1 to 114)**: e.g., `"2:255"` $\rightarrow$ Surah 2.
2. **Canonical Arabic Names**: e.g., `البقرة`, `آل عمران`, `الكهف`.
3. **Common Arabic Variations & Aliases**:
   - `بني إسرائيل` $\rightarrow$ Resolves to Surah 17 (`الإسراء`).
   - `تبارك` $\rightarrow$ Resolves to Surah 67 (`الملك`).
   - `فاطر` / `الملائكة` $\rightarrow$ Resolves to Surah 35 (`فاطر`).
   - `المؤمن` $\rightarrow$ Resolves to Surah 40 (`غافر`).
   - `الدخان` $\rightarrow$ Resolves to Surah 44.
   - `عم` / `النبأ` $\rightarrow$ Resolves to Surah 78 (`النبأ`).
4. **Standard English Transliterations & Aliases**:
   - `Al-Baqarah`, `Baqarah`, `Al-Baqara`, `The Cow` $\rightarrow$ Surah 2.
   - `Ali 'Imran`, `Al-Imran`, `Family of Imran` $\rightarrow$ Surah 3.
   - `Al-Ikhlas`, `Ikhlas`, `Sincerity` $\rightarrow$ Surah 112.

#### Stage 4: Verse Range & List Extraction
Once the Surah tokens are identified, the remaining numeric tokens are evaluated using a deterministic grammar:

| Syntax Pattern | Input Example | Extracted Ayah Array |
| :--- | :--- | :--- |
| **Direct Colon Notation** | `2:255`, `18:10-15` | `[255]`, `[10, 11, 12, 13, 14, 15]` |
| **Single Ayah** | `البقرة 10`, `Al-Baqarah verse 10` | `[10]` |
| **Continuous Range (Hyphen)** | `آل عمران 13-15`, `Al-Imran 13-15` | `[13, 14, 15]` |
| **Continuous Range (Arabic Text)** | `من 10 إلى 15`, `10 حتى 15` | `[10, 11, 12, 13, 14, 15]` |
| **Continuous Range (English Text)**| `10 to 15` | `[10, 11, 12, 13, 14, 15]` |
| **Discrete Verse List** | `النساء 5 و7 و9`, `Nisa 5, 7, 9` | `[5, 7, 9]` |
| **Whole Surah Intent** | `سورة الإخلاص`, `Surah Al-Ikhlas` | `[1, 2, 3, 4]` (Full Surah span) |

#### Stage 5: Boundary & Integrity Validation
The resolved coordinates are cross-checked against the immutable Surah metadata table:
1. `surahNumber` must be an integer between `1` and `114`.
2. Every `ayahNumber` in the resolved list must satisfy: $1 \le \text{ayahNumber} \le \text{totalVerses}(\text{surahNumber})$.
3. Discrete ranges (`from_ayah` to `to_ayah`) must satisfy $\text{from\_ayah} \le \text{to\_ayah}$. A reversed range (e.g., `"15-10"`) is automatically normalized to `[10..15]` with an informative notification, or rejected if ambiguous.

---

### 4. Structured Output Contract

The parser yields a strongly typed TypeScript contract:

```typescript
export interface ParsedQuerySuccess {
  status: 'SUCCESS';
  rawQuery: string;
  surah: {
    number: number;
    nameAr: string;
    nameEn: string;
    totalVerses: number;
  };
  ayahs: number[]; // Ordered, de-duplicated list of requested verse numbers
  ranges: Array<{ from: number; to: number }>; // Normalized continuous spans
  isWholeSurah: boolean;
}

export interface ParsedQueryError {
  status: 'ERROR';
  rawQuery: string;
  errorCode: 
    | 'EMPTY_QUERY'
    | 'UNKNOWN_SURAH'
    | 'AMBIGUOUS_QUERY'
    | 'VERSE_OUT_OF_BOUNDS'
    | 'INVALID_NUMERIC_RANGE'
    | 'NO_VERSE_SPECIFIED';
  messageAr: string;
  messageEn: string;
  context?: Record<string, unknown>;
}

export type ParseQueryResult = ParsedQuerySuccess | ParsedQueryError;
```

---

### 5. Edge Cases & Error Handling Matrix

| Query Input | Evaluated Failure Mode | System Response & User Message |
| :--- | :--- | :--- |
| `""` (Empty string or whitespace) | `EMPTY_QUERY` | **Ar**: *"يرجى إدخال اسم السورة ورقم الآية للبحث."*<br>**En**: *"Please enter a Surah name and Ayah number to search."* |
| `"البقرة 287"` | `VERSE_OUT_OF_BOUNDS` | **Ar**: *"سورة البقرة تحتوي على 286 آية فقط. الآية (287) غير موجودة."*<br>**En**: *"Surah Al-Baqarah contains only 286 verses. Verse 287 does not exist."* |
| `"سورة غير معروفة 5"` | `UNKNOWN_SURAH` | **Ar**: *"لم يتم التعرف على اسم السورة. يرجى التحقق من اسم السورة وإعادة المحاولة."*<br>**En**: *"Surah name not recognized. Please check the spelling and try again."* |
| `"2 10"` (Ambiguous numbers) | `AMBIGUOUS_QUERY` | **Ar**: *"طلبك غير واضح. هل تقصد سورة البقرة (2) الآية 10؟ يرجى استخدام صيغة 'البقرة 10' أو '2:10'."*<br>**En**: *"Ambiguous query. Did you mean Surah 2, Verse 10? Please use format '2:10' or 'Al-Baqarah 10'."* |
| `"النساء 10-5"` (Inverted range) | `INVALID_NUMERIC_RANGE` | Automatically corrected to `5-10` with user notification: *"تم تصحيح نطاق الآيات من 5 إلى 10."* |
| `"الكهف"` (No Ayah specified) | `WHOLE_SURAH_INTENT` | Prompts user with first 10 verses of Surah Al-Kahf with an option to browse the entire Surah. |
