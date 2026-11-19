# تَدَبُّر | TADABBUR
## Architectural Decision Records (ADRs), Risks & Assumptions

**Document Version**: 1.0.0  
**Phase**: Phase 1 — Foundation & Architecture  
**Status**: Formal Architectural Baseline  

---

### 1. Architectural Decision Records (ADRs)

#### ADR-001: Prohibition of Generative AI & Stochastic Language Models
- **Status**: **Approved / Non-Negotiable**
- **Context**: The product requires resolving user queries to Quranic verses and classical exegesis. Some modern applications utilize Large Language Models (LLMs) to synthesize, summarize, or interpret religious texts.
- **Decision**: All generative AI components, LLM integrations, conversational chatbots, and automated summarization engines are strictly banned from the Tadabbur architecture.
- **Consequences**:
  - *Positive*: Eliminates all risk of AI hallucination, religious distortion, theological inaccuracies, and ethical/legal liabilities. Guarantees 100% fidelity to classical scholarship.
  - *Negative*: Requires developing a robust, deterministic natural language regex/token parser to handle human query phrasing.

---

#### ADR-002: Static-First Architecture & GitHub Pages Target
- **Status**: **Approved**
- **Context**: The application must be accessible worldwide without ongoing operational server costs or database hosting overhead.
- **Decision**: The system is designed as a pure client-side web application deployed to static web hosts (specifically GitHub Pages). All business logic, search parsing, and data retrieval execute locally in the browser runtime.
- **Consequences**:
  - *Positive*: Zero hosting costs, infinite scalability, high availability, zero server maintenance, zero backend security vulnerabilities.
  - *Negative*: Requires shipping datasets directly to the client or caching them on-demand into browser-local storage (IndexedDB).

---

#### ADR-003: Storage Abstraction Layer (Repository Pattern)
- **Status**: **Approved**
- **Context**: Phase 1 targets a static web application, but future releases must support a native Android application using the same codebase.
- **Decision**: Isolate all data operations behind pure TypeScript repository interfaces (`IQuranRepository`, `ITafsirRepository`, `IPackageRepository`).
- **Consequences**:
  - *Positive*: Web builds use an `IndexedDBStorageAdapter`. Future Android builds (via Capacitor) use a `CapacitorSQLiteStorageAdapter` without modifying a single line of domain or presentation code.
  - *Negative*: Slight initial interface development overhead compared to directly calling IndexedDB inside components.

---

#### ADR-004: Tanzil Project as the Sole Canonical Quran Text Source
- **Status**: **Approved**
- **Context**: The Quran text must be authentic, verified, complete, and legally distributable.
- **Decision**: Adopt the Tanzil Project (`tanzil.net`) Uthmani text under Creative Commons Attribution 3.0 (verbatim clause) as the sole canonical Quran text source.
- **Consequences**:
  - *Positive*: Verifiable alignment with the King Fahd Complex Madinah Mushaf; exact 6,236 Ayah boundaries; well-documented license.
  - *Negative*: Canonical text cannot be modified. All search normalization must be stored in a separate indexing field. Tanzil attribution and link are legally mandatory.

---

#### ADR-005: Strict Quarantine Policy for Unverified Tafsir Datasets
- **Status**: **Approved**
- **Context**: Audit of `spa5k/tafsir_api` revealed that classical works (Al-Qurtubi, Al-Tabari) lack explicit digital edition provenance, contain upstream segmentation bugs (`known_source_errors.json`), and have missing files for grouped verses (`empty_ayahs.json`).
- **Decision**:
  1. **Tafsir Ibn Kathir**: Conditionally approved for Phase 2 ingestion after range transformation and cross-verification.
  2. **Tafsir Al-Qurtubi**: **BLOCKED — LICENSE OR PROVENANCE NOT VERIFIED**.
  3. **Tafsir Al-Tabari**: **BLOCKED — LICENSE OR PROVENANCE NOT VERIFIED**.
- **Consequences**:
  - *Positive*: Prevents importing corrupted data, intellectual property violations, and distributing unverified transcriptions.
  - *Negative*: Al-Qurtubi and Al-Tabari will not be bundled in Phase 1 or Phase 2; their integration is deferred to Phase 3 as optional verified packages.

---

#### ADR-006: Range-Aware Multi-Verse Database Schema
- **Status**: **Approved**
- **Context**: Classical exegeses frequently explain clusters of verses in a single discourse (e.g., verses 1–5). A naive 1-to-1 table schema causes missing data or forces artificial text duplication.
- **Decision**: Design the `tafsir_entries` schema with explicit `from_ayah` and `to_ayah` range columns and composite indices.
- **Consequences**:
  - *Positive*: Accurately models classical commentary structures. Any query for an Ayah falling within $[from, to]$ cleanly resolves to the parent commentary with zero text duplication.
  - *Negative*: Requires range-matching query logic in both SQL (`WHERE from_ayah <= ? AND to_ayah >= ?`) and IndexedDB (cursor range scanning).

---

#### ADR-007: Technology Selection: React + TypeScript + Vite + Vitest
- **Status**: **Approved**
- **Context**: Selecting a lightweight, maintainable, performant frontend stack.
- **Decision**: Standardize on React with TypeScript, bundled by Vite, tested with Vitest.
- **Consequences**:
  - *Positive*: Instant HMR, minimal production bundle size, native TypeScript type safety, excellent RTL layout management, and fast testing.
  - *Negative*: None. Standard industry baseline.

---

### 2. Unresolved Decisions & Open Architecture Questions

| ID | Topic | Context & Options | Resolution Target |
| :--- | :--- | :--- | :--- |
| **UND-01** | **Compression Format for Optional Packages** | Classical Tafsir texts can reach 40–100 MB uncompressed. We must evaluate browser-native decompression (`DecompressionStream` for GZIP) vs. binary SQLite sharding for IndexedDB streaming. | Phase 2 Milestone |
| **UND-02** | **Accredited Print Edition Selection for Blocked Sources** | To unblock Al-Qurtubi and Al-Tabari, we must establish which specific scholarly print edition (e.g., Dar al-Kutub al-Ilmiyyah vs. Mu'assasat al-Risalah) will serve as our digital transcription baseline. | Phase 3 Planning |
| **UND-03** | **English Translation Inclusion** | The application is currently Arabic-first for commentary text. The product owner must determine whether an authorized English Quran translation (e.g., Saheeh International or Clear Quran) should accompany the Arabic verses in bilingual mode. | Phase 2 Review |

---

### 3. Risk Assessment & Mitigation Matrix

| Risk ID | Risk Description | Severity | Probability | Architectural Mitigation |
| :--- | :--- | :---: | :---: | :--- |
| **RSK-01** | **Browser Storage Quota Eviction**: Browser IndexedDB data could theoretically be purged on mobile browsers under severe disk pressure. | Medium | Low | Request `navigator.storage.persist()` on first launch to grant persistent, non-evictable storage permissions. |
| **RSK-02** | **XSS Injection via Legacy HTML in Tafsir**: Scraped classical text containing raw HTML might carry malicious script tags or event handlers. | High | Medium | Pass all rich text through a strict `DOMPurify` sanitizer whitelist before injecting into React components. |
| **RSK-03** | **Misalignment of Verses in Upstream Tafsir**: Scraped datasets may assign commentary to the wrong Ayah. | Critical | Medium | Maintain an automated data validation test checking entry counts against Tanzil verse bounds; flag known error Ayahs as unlinked. |
| **RSK-04** | **Static Deep Link 404 on GitHub Pages**: Direct navigation to subpaths on GitHub Pages can trigger 404 errors. | Medium | High | Use Hash-based routing (`/#/surah/2/ayah/255`) or include the standard GitHub Pages SPA 404-to-index redirect script. |

---

### 4. Technical Assumptions

1. **Host Environment**: The user's browser supports modern Web APIs: IndexedDB 2.0, Service Workers, Web Crypto (`crypto.subtle.digest` for SHA-256), and ES2022 JavaScript.
2. **Text Integrity**: The Tanzil Project text dataset is immutable and mathematically exact (114 Surahs, 6,236 Ayahs).
3. **No External APIs Required**: The application must function 100% autonomously without making outbound network requests once static assets and local storage are initialized.
