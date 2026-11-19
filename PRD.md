# تَدَبُّر | TADABBUR
## Product Requirements Document (PRD)

**Document Version**: 1.0.0  
**Phase**: Phase 1 — Foundation & Architecture  
**Product Status**: Approved Architectural Baseline  

---

### 1. Introduction & Objectives

The purpose of this Product Requirements Document is to define the functional, technical, non-functional, and verification criteria for **Tadabbur (تَدَبُّر)**. 

#### 1.1 Primary Objectives
1. Provide an intuitive, natural language query interface for Arabic and English users to locate Quranic verses and their scholarly classical Tafsir.
2. Maintain 100% textual fidelity to canonical Islamic exegesis by eliminating all generative AI or synthetic text processing.
3. Deliver a high-performance, offline-first client-side web application suitable for deployment on static hosting (GitHub Pages) with a straightforward path to native Android deployment via Capacitor.
4. Establish cryptographic integrity and strict licensing compliance for all bundled and downloadable textual data.

---

### 2. Functional Requirements (FR)

#### 2.1 Query Processing & Search Resolution Engine
- **FR-01: Natural Query Parsing**: The system shall deterministically parse free-form text input containing Surah designations and Ayah specifications in Arabic and English.
- **FR-02: Surah Resolution**:
  - The system shall match Surahs against canonical Arabic names (e.g., `البقرة`), standard transliterations (e.g., `Al-Baqarah`, `Baqara`), common Arabic variations without diacritics/tashkeel, and historical aliases (e.g., `بني إسرائيل` for Surah Al-Isra, `تبارك` for Surah Al-Mulk).
  - Ambiguous queries that cannot be resolved with certainty must be rejected with an informative error message asking the user for clarification.
- **FR-03: Ayah Specification Handling**:
  - **Single Ayah**: Support input such as `"الآية 255"`, `"verse 255"`, `":255"`, `"255"`.
  - **Continuous Range**: Support hyphenated or keyword-based ranges such as `"10-15"`, `"من 10 إلى 15"`, `"10 to 15"`.
  - **Discrete Verse List**: Support conjunction-based listings such as `"5 و 7 و 9"`, `"5, 7, 9"`.
  - **Numeral Independence**: The system shall seamlessly accept both Western Arabic numerals (`0-9`) and Eastern Arabic-Indic numerals (`٠-٩`).
- **FR-04: Verse Boundary Validation**:
  - The system shall validate requested Ayah numbers against the immutable verse count of the resolved Surah (e.g., Surah Al-Fatihah = 7 verses; Surah Al-Baqarah = 286 verses).
  - Requests exceeding the bounds of a Surah (e.g., `"Al-Baqarah 287"`) must be rejected with an explicit boundary error indicating the maximum valid verse number.

#### 2.2 Quran Text Presentation
- **FR-05: Immutable Quran Rendering**: The system shall render the requested verses using the verbatim Uthmani script sourced from the Tanzil Project.
- **FR-06: Quran Text Search Normalization**: For internal query resolution and keyword search, a separate normalized index shall be maintained without ever modifying the canonical Uthmani text.
- **FR-07: Verse Metadata Display**: Each rendered verse shall clearly display Surah name, Surah number, Ayah number, Juz number, and Hizb quarter.

#### 2.3 Tafsir Exegesis Retrieval & Multi-Verse Range Handling
- **FR-08: Scholarly Tafsir Retrieval**: The system shall retrieve the verbatim exegesis text corresponding to the requested Surah and Ayah from the currently active Tafsir source.
- **FR-09: Grouped Verse Handling**:
  - Classical exegeses frequently group verses into thematic clusters (e.g., Surah Al-Baqarah verses 1–5 explained as a unified entry). The system shall detect when a requested verse falls within a multi-verse range and display the complete entry while clearly stating the full verse span covered (`الآيات 1 إلى 5`).
- **FR-10: Missing Commentary Handling**: If a specific Ayah has no commentary in the selected source (or was flagged in upstream source errors as unlinked), the application shall display an explicit status message: `"لا يتوفر تفسير لهذه الآية في الطبعة المحددة"` ("No commentary is available for this verse in the selected edition"). Under no circumstances shall text from an adjacent verse be substituted.
- **FR-11: Scholarly Attribution**: Every rendered Tafsir passage must display an immutable scholarly attribution card containing:
  - Canonical Book Title (e.g., *تفسير القرآن العظيم*)
  - Author Name (e.g., *الإمام الحافظ ابن كثير*)
  - Digital Transcription Source & Provenance
  - Legal License Notice

#### 2.4 Data Package Management & Storage
- **FR-12: Core Dataset Bundling**: The Quranic text and default Tafsir (upon license verification) shall be accessible offline immediately upon initial application load.
- **FR-13: Optional Source Installation**: Users shall have the ability to download optional scholarly Tafsir packages (e.g., Al-Qurtubi, Al-Tabari) directly into browser IndexedDB.
- **FR-14: Cryptographic Checksum Verification**: Before committing any downloaded data package into local storage, the system shall compute its SHA-256 hash and verify it against the signed package manifest. Corrupted or mismatched packages must be rejected with automatic rollback.
- **FR-15: Storage Management**: Users shall be able to inspect the storage footprint of each installed package and delete optional packages to free up device storage.

#### 2.5 Localization & User Preferences
- **FR-16: Bilingual RTL/LTR Interface**:
  - Full bidirectional support: Arabic interface rendered in Right-to-Left (RTL); English interface rendered in Left-to-Right (LTR).
  - Language toggle switches interface labels, input guidance, and error messages.
- **FR-17: Persistent Local Preferences**: User settings (active language, active Tafsir source, font scale, reading history, and bookmarked verses) shall persist locally in IndexedDB/LocalStorage without requiring user accounts or cloud synchronization.

---

### 3. Non-Functional Requirements (NFR)

#### 3.1 Static Hosting & Infrastructure
- **NFR-01: Zero-Server Operation**: The application must execute entirely within the user's web browser and be deployable to static hosting environments (specifically GitHub Pages) via automated CI/CD.
- **NFR-02: Zero External Credential Exposure**: The frontend codebase shall contain no API keys, bearer tokens, private credentials, or dependencies on billable external APIs.

#### 3.2 Performance & Responsiveness
- **NFR-03: Query Resolution Latency**: Deterministic input parsing and Surah/Ayah resolution must complete in `< 15ms` on standard mobile processors.
- **NFR-04: IndexedDB Data Retrieval**: Rendering the Quran text and Tafsir for a single verse or continuous range of up to 10 verses must complete in `< 50ms` from local storage.
- **NFR-05: Minimal Initial Bundle**: The production JavaScript and CSS bundle (excluding Quran and Tafsir text data) must remain under `250 KB` gzipped.

#### 3.3 Reliability & Offline Operation
- **NFR-06: Complete Offline Availability**: Through a Service Worker (PWA), the application shell, fonts, and previously installed data packages must remain 100% operational in the absence of internet connectivity.
- **NFR-07: Atomic Transactions**: All local storage writes for data packages must be transactional. A failure during package download or extraction must never leave the local database in a corrupted or half-populated state.

#### 3.4 Security & Data Privacy
- **NFR-08: Zero User Tracking**: No analytics cookies, tracking beacons, IP logging, or third-party telemetric scripts shall be loaded.
- **NFR-09: Safe Content Rendering**: Tafsir texts (which may contain legacy HTML markup from transcription sources) must be strictly sanitized using an approved DOM sanitizer (DOMPurify) before injection into the DOM to eliminate Cross-Site Scripting (XSS) vectors.

#### 3.5 Cross-Platform Portability
- **NFR-10: Native Android Readiness**: The domain, application, and repository interfaces must be isolated from the browser runtime so they can run unchanged on Android via Capacitor using a SQLite storage plugin.

---

### 4. User Stories & Acceptance Criteria

#### User Story 1: Arabic Single Ayah Natural Search
> **As an** Arabic-speaking user,  
> **I want to** type `"تفسير الآية 255 من سورة البقرة"`,  
> **So that I can** read the original verse and its classical explanation by Ibn Kathir immediately.

- **Acceptance Criteria**:
  - **Given** the user is on the search screen with Arabic interface selected,
  - **When** the user inputs `"تفسير الآية 255 من سورة البقرة"` and submits the query,
  - **Then** the search engine parses Surah 2 (البقرة) and Ayah 255 (آية الكرسي),
  - **And** the Uthmani text of Ayat al-Kursi is rendered with Uthmani typography,
  - **And** the corresponding Tafsir from Ibn Kathir is retrieved and rendered,
  - **And** the attribution card displays `"تفسير القرآن العظيم - الإمام الحافظ ابن كثير"`.

#### User Story 2: Continuous Verse Range Resolution
> **As a** Quran student,  
> **I want to** search for `"آل عمران 13-15"`,  
> **So that I can** study the sequential context of these three verses together.

- **Acceptance Criteria**:
  - **Given** the application is open in either Arabic or English mode,
  - **When** the user enters `"آل عمران 13-15"`,
  - **Then** the parser resolves Surah 3 (آل عمران) and Ayahs 13, 14, and 15,
  - **And** all three verses are displayed in sequence,
  - **And** the Tafsir entries for verses 13, 14, and 15 (or the combined multi-verse entry if grouped) are retrieved and clearly displayed with range tags.

#### User Story 3: Out-of-Bounds Error Prevention
> **As a** user who accidentally types an invalid verse number,  
> **I want to** receive a clear, informative error,  
> **So that I know** the valid verse boundaries of that Surah.

- **Acceptance Criteria**:
  - **Given** Surah Al-Fatihah has 7 verses,
  - **When** the user enters `"الفاتحة 8"`,
  - **Then** the search engine rejects the request without crashing,
  - **And** an error message is displayed: `"سورة الفاتحة تحتوي على 7 آيات فقط. الآية المطلوبة (8) غير صحيحة."` (or English equivalent),
  - **And** no fabricated or placeholder Tafsir text is rendered.

#### User Story 4: Offline Study Capability
> **As a** traveler with no internet access,  
> **I want to** open Tadabbur and search verses,  
> **So that I can** continue my Quranic reading without connection dropouts.

- **Acceptance Criteria**:
  - **Given** the user has loaded Tadabbur at least once while online,
  - **When** the device is placed in Airplane Mode (offline) and the application is reopened,
  - **Then** the Service Worker serves the application shell,
  - **And** queries for bundled Surahs and Tafsir resolve normally from IndexedDB with zero network errors.

#### User Story 5: Optional Tafsir Source Installation
> **As an** advanced researcher,  
> **I want to** download Tafsir Al-Qurtubi as an optional package,  
> **So that I can** consult Maliki jurisprudence and legal rulings.

- **Acceptance Criteria**:
  - **Given** Tafsir Al-Qurtubi is verified and available in the package catalog,
  - **When** the user navigates to "Manage Tafsirs" and clicks "Install",
  - **Then** the client downloads the package file and computes its SHA-256 hash,
  - **And** upon hash verification, populates the IndexedDB `tafsir_entries` store for Al-Qurtubi,
  - **And** marks the source as active and selectable in the source dropdown.

---

### 5. Technical Constraints Matrix

| Constraint | Architectural Decision | Rationale |
| :--- | :--- | :--- |
| **No Backend Server** | Pure static Single Page Application (SPA) | Deployed on GitHub Pages with zero operating cost and high availability. |
| **No Generative AI** | Deterministic Regex & Token-based NLP | Eliminates religious inaccuracies, hallucinations, and moral liabilities. |
| **Large Text Volumes** | IndexedDB Storage with Sharded Bundles | Classical Tafsirs range from 20MB to 100MB; LocalStorage is limited to 5MB. |
| **Future Mobile Target** | Clean Architecture / Repository Abstraction | Ensures identical TypeScript use cases can interface with SQLite on Android. |
