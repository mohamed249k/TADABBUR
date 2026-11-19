# تَدَبُّر | TADABBUR
## Comprehensive Quality Assurance & Testing Strategy

**Document Version**: 1.0.0  
**Phase**: Phase 1 — Foundation & Architecture  
**Test Frameworks**: Vitest (Unit & Integration), Playwright (End-to-End Browser Automation)  

---

### 1. Quality Assurance Mandate & Objectives

Tadabbur handles sacred Quranic scripture and authoritative classical Islamic exegesis. Software errors, typographical alterations, dropped verses, or incorrect Ayah alignments are considered critical defects. 

The testing architecture must enforce **zero-defect data integrity**, **deterministic query resolution**, and **complete offline reliability**.

---

### 2. Multi-Tier Testing Pyramid

```mermaid
flowchart TD
    subgraph E2E_Tier ["Tier 3: Browser & Offline E2E Tests (Playwright)"]
        E2E_PWA["Service Worker & Offline PWA Tests"]
        E2E_UI["RTL/LTR Layout & Font Rendering Tests"]
        E2E_Pkg["Data Package Download & Storage Tests"]
    end

    subgraph Integration_Tier ["Tier 2: Repository & Storage Integration (Vitest + Fake-IndexedDB)"]
        Int_IDB["IndexedDB Schema & Migration Tests"]
        Int_TafsirRange["Multi-Verse Range & Gap Resolution Tests"]
        Int_Security["DOMPurify XSS Sanitization Tests"]
        Int_Checksum["SHA-256 Package Integrity Tests"]
    end

    subgraph Unit_Tier ["Tier 1: Core Domain & Data Ingestion (Vitest)"]
        Unit_Quran["Quran Text Invariance & Verse Count Invariant Tests"]
        Unit_Parser["Deterministic Query Parser Test Suite (100+ cases)"]
        Unit_Validator["Surah Bounds & Numeral Conversion Tests"]
        Unit_Normalizer["Arabic Orthographic Normalization Tests"]
    end

    Unit_Tier --> Integration_Tier --> E2E_Tier
```

---

### 3. Tier 1: Core Domain & Data Ingestion Tests

#### 3.1 Quran Text Invariance & Integrity Suite
Before any release or data packaging, automated tests must verify the Tanzil source dataset against fixed mathematical invariants:
1. **Total Surah Invariant**: Exactly 114 Surahs must exist (`expect(surahs.length).toBe(114)`).
2. **Total Ayah Invariant**: Exactly 6,236 Ayahs must exist (`expect(ayahs.length).toBe(6236)`).
3. **Surah Boundary Invariants**: Verify the exact verse count for each individual Surah (e.g., Al-Fatihah = 7, Al-Baqarah = 286, An-Nas = 6).
4. **Bismillah Invariant**: Surah At-Tawbah (Surah 9) must have `bismillah_prefixed = 0`; all other 113 Surahs must have `bismillah_prefixed = 1`.
5. **Text Immutability Checksum**: The cryptographic SHA-256 hash of the bundled Uthmani text file must match the verified Tanzil release hash.

#### 3.2 Deterministic Search Parser Test Suite
A comprehensive matrix of at least 100 test queries must execute on every commit, verifying:
- **Arabic Single Ayah**: `"البقرة 255"`, `"تفسير الآية 10 من سورة الفاتحة"`, `"سورة الكهف اية 1"`.
- **Arabic Continuous Ranges**: `"آل عمران 13-15"`, `"من 10 إلى 15 من سورة النساء"`, `"يوسف 1 حتى 6"`.
- **Arabic Discrete Lists**: `"النساء 5 و 7 و 9"`, `"البقرة 10، 20، 30"`.
- **Arabic Aliases**: `"بني إسرائيل 1"` $\rightarrow$ Surah 17; `"تبارك 2"` $\rightarrow$ Surah 67; `"عم 1"` $\rightarrow$ Surah 78.
- **Eastern Arabic-Indic Numerals**: `"البقرة ٢٥٥"` $\rightarrow$ Ayah 255; `"آل عمران ١٣-١٥"` $\rightarrow$ Ayahs 13–15.
- **English Single & Ranges**: `"Al-Baqarah 255"`, `"Surah 2:255"`, `"Ali 'Imran 13-15"`, `"The Cow 255"`.
- **Out of Bounds Rejection**: `"الفاتحة 8"` $\rightarrow$ Must throw `VERSE_OUT_OF_BOUNDS`.
- **Ambiguity Rejection**: `"10 20"` without keywords $\rightarrow$ Must return `AMBIGUOUS_QUERY`.

---

### 4. Tier 2: Storage Integration & Multi-Verse Range Tests

#### 4.1 Multi-Verse Tafsir Range & Gap Resolution
Tests verify that the repository correctly retrieves grouped commentary:
- **Scenario A: Verse Inside Multi-Verse Group**:
  - Given a Tafsir entry stored with `from_ayah: 1, to_ayah: 5`.
  - When querying for Ayah `3`, the repository must return the entry with `span: [1, 5]`.
- **Scenario B: Verse with Missing Commentary**:
  - Given an Ayah intentionally omitted or unlinked in upstream sources.
  - When querying for this Ayah, the repository must return `status: 'UNAVAILABLE'`.
  - The test must assert that no text from adjacent Ayahs (e.g., Ayah - 1 or Ayah + 1) is returned.

#### 4.2 Storage Transactional Rollback & Corruption Prevention
- **Corrupt Package Rejection**: Provide a mock data package whose content does not match its declared SHA-256 checksum.
  - The test asserts that the import fails, throws `CHECKSUM_MISMATCH_ERROR`, and leaves existing IndexedDB tables untouched.

---

### 5. Tier 3: Security & Offline PWA Tests

#### 5.1 DOMPurify XSS Sanitization Tests
Because legacy digital transcriptions may contain embedded HTML, all rendered Tafsir output is sanitized:
- Inject malicious payloads into mock Tafsir entries:
  - `<script>alert('xss')</script>`
  - `<img src="x" onerror="stealData()"/>`
  - `<a href="javascript:malicious()">click</a>`
- Assert that DOMPurify strips all executable scripts and event handlers before rendering.

#### 5.2 Offline PWA Execution (Playwright)
- Automated Playwright test:
  1. Load application at `http://localhost:5173`.
  2. Disconnect browser network (`context.setOffline(true)`).
  3. Reload page.
  4. Perform query: `"البقرة 255"`.
  5. Assert that the Uthmani verse and Ibn Kathir Tafsir render identically to online mode with zero failed network requests.

---

### 6. Automated CI/CD Testing Pipeline

Every pull request and build must pass the following pipeline before merging:

```bash
# 1. Typecheck the entire codebase
npm run typecheck

# 2. Execute unit and data invariant tests
npm run test:unit

# 3. Execute storage integration tests
npm run test:integration

# 4. Verify production bundle size (< 250 KB JS)
npm run build && npm run size-limit
```
