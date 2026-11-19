# تَدَبُّر | TADABBUR
## Four-Phase Implementation Roadmap & Milestones

**Document Version**: 1.0.0  
**Phase**: Phase 1 — Foundation & Architecture  
**Execution Strategy**: Sequential Phase Gates with Mandatory Owner Sign-off  

---

### 1. Roadmap Overview & Phased Architecture

To guarantee uncompromising data integrity, legal compliance, and technical stability, the development of **Tadabbur** is structured into four sequential, gate-governed phases:

```mermaid
flowchart LR
    Phase1["Phase 1: Foundation & Data Validation"]
    --> Gate1{Acceptance Gate 1}
    --> Phase2["Phase 2: Core Ingestion & Search Engine"]
    --> Gate2{Acceptance Gate 2}
    --> Phase3["Phase 3: Presentation, UI/UX & Offline"]
    --> Gate3{Acceptance Gate 3}
    --> Phase4["Phase 4: QA, Security Audit & RC"]
    --> FinalRelease["Production Deployment (GitHub Pages)"]
```

---

### 2. Phase 1: Foundation, Architecture & Data Validation (CURRENT PHASE)

#### 2.1 Scope & Primary Objectives
- Establish the technical architecture, project repository scaffold, and TypeScript/Vite development environment.
- Formulate complete architectural, database, search, and testing specifications.
- Conduct a rigorous data source and licensing audit of Tanzil (Quran text) and candidate Tafsir sources (`spa5k/tafsir_api`).
- Establish strict data quarantine boundaries for unverified sources.

#### 2.2 Tasks & Work Breakdown
- [x] **Task 1.1**: Workspace inspection and environment verification.
- [x] **Task 1.2**: Comprehensive data source and licensing investigation (Tanzil & `spa5k/tafsir_api`).
- [x] **Task 1.3**: Architectural design (Clean Architecture, static hosting, Capacitor Android readiness).
- [x] **Task 1.4**: Database design (SQLite DDL & IndexedDB multi-verse range mapping).
- [x] **Task 1.5**: Search engine specification (deterministic Arabic/English parsing grammar).
- [x] **Task 1.6**: Quality assurance and testing strategy formulation.
- [x] **Task 1.7**: Initial project scaffold (TypeScript, Vite, package scripts, modular folder hierarchy).
- [x] **Task 1.8**: Architectural Decision Records (ADRs) and risk assessment documentation.

#### 2.3 Deliverables
1. `PROJECT_OVERVIEW.md`
2. `PRD.md`
3. `PROJECT_ARCHITECTURE.md`
4. `DATABASE_DESIGN.md`
5. `DATA_SOURCES_AND_LICENSES.md`
6. `SEARCH_ENGINE_SPEC.md`
7. `TESTING_STRATEGY.md`
8. `IMPLEMENTATION_ROADMAP.md`
9. `PROJECT_DECISIONS.md`
10. Clean Vite + TypeScript scaffold with zero unnecessary dependencies.

#### 2.4 Acceptance Criteria (Gate 1)
- [x] All 9 core documentation files exist in the project root.
- [x] Static hosting compatibility (GitHub Pages) is proven without dynamic backend requirements.
- [x] Quran source (Tanzil) is verified under CC-BY 3.0 with verbatim terms.
- [x] Unverified Tafsir datasets (Al-Qurtubi and Al-Tabari) are explicitly marked `BLOCKED`.
- [x] Multi-verse Tafsir range handling and missing commentary rules are defined.
- [x] Project owner formal inspection and authorization to begin Phase 2.

---

### 3. Phase 2: Core Data Ingestion, Search Engine & Storage Layer

#### 3.1 Scope & Primary Objectives
- Implement the immutable Quran data ingestion pipeline using verified Tanzil Uthmani data.
- Implement the deterministic natural language search parser and Surah bounds validator.
- Implement the IndexedDB storage layer with multi-verse range query support.
- Implement data transformation and sanitization for conditionally approved Tafsir Ibn Kathir.

#### 3.2 Tasks & Work Breakdown
- **Task 2.1: Data Ingestion Scripts**:
  - Download and verify Tanzil Uthmani text (`quran-uthmani.txt`) and clean text (`quran-simple-clean.txt`).
  - Generate static metadata bundle for 114 Surahs and 6,236 Ayahs with SHA-256 validation.
- **Task 2.2: Deterministic Search Parser Implementation**:
  - Implement text normalizer (Eastern numeral conversion, Tashkeel removal, Alif unification).
  - Implement tokenization, stop-word removal, and Surah alias dictionary.
  - Implement Ayah range, colon notation, and conjunction list extractors.
  - Implement boundary validator with comprehensive error messages.
- **Task 2.3: IndexedDB Storage Adapter**:
  - Implement `IndexedDBQuranRepository` and `IndexedDBTafsirRepository`.
  - Implement cursor-based multi-verse range lookup algorithm.
  - Implement schema migration handler and transaction wrappers.
- **Task 2.4: Ibn Kathir Data Sanitizer & Transformer**:
  - Transform upstream Ibn Kathir text into range-aware schema (`from_ayah`, `to_ayah`).
  - Sanitize legacy HTML markup and extract attribution metadata.
- **Task 2.5: Automated Unit Testing**:
  - Execute Vitest suite covering 100+ search query variants and data invariants.

#### 3.3 Acceptance Criteria (Gate 2)
- Unit tests pass with 100% success across all 114 Surahs and 6,236 Ayahs.
- Deterministic parser resolves all supported Arabic and English query variations.
- Out-of-bounds queries fail gracefully with explicit errors.
- Ibn Kathir commentary renders accurately for both single verses and multi-verse ranges.

---

### 4. Phase 3: Bilingual Presentation Layer, UI/UX & Offline Integration

#### 4.1 Scope & Primary Objectives
- Build the responsive, accessible, Arabic-first user interface in React.
- Implement full RTL (Arabic) and LTR (English) directional layout switching.
- Implement Service Worker caching for 100% offline PWA operation.
- Implement local user preferences (bookmarks, reading history, font scale).
- Implement the Data Package Manager UI for inspecting storage and installing verified packages.

#### 4.2 Tasks & Work Breakdown
- **Task 3.1: Typography & Visual Foundation**:
  - Integrate authentic Uthmani Quranic typography (Amiri Quran font) with custom font-scaling controls.
  - Design clean, distraction-free reading cards for Quran verses and scholarly Tafsir texts.
- **Task 3.2: Search Bar & Interaction State**:
  - Build responsive search input with live syntax hints and localized validation error display.
  - Provide quick-access chips for common searches and recent query history.
- **Task 3.3: Tafsir Display & Scholarly Attribution Card**:
  - Render exegesis blocks with explicit multi-verse span badges (`الآيات 13 - 15`).
  - Render verified attribution cards showing author, classical title, and digital edition notes.
  - Display explicit "No commentary available" notice for unlinked/empty Ayahs.
- **Task 3.4: Service Worker & PWA Manifest**:
  - Configure Workbox / Vite PWA plugin with cache-first strategy for static assets and text data.
  - Create offline status indicators and background sync handlers.
- **Task 3.5: Package Manager UI**:
  - Interface displaying installed sources, storage sizes, and SHA-256 verification status.

#### 4.3 Acceptance Criteria (Gate 3)
- Application operates completely offline in Airplane Mode with zero network failures.
- Arabic layout renders flawlessly in RTL; English renders in LTR with instant toggle.
- DOMPurify prevents all script injection from legacy commentary HTML.
- Lighthouse PWA score $\ge 95$ across performance, accessibility, and best practices.

---

### 5. Phase 4: Quality Assurance, Security Audit, E2E Testing & Release Candidate

#### 5.1 Scope & Primary Objectives
- Conduct exhaustive browser-level testing using Playwright.
- Perform a comprehensive security and XSS audit.
- Validate static deployment on GitHub Pages with automated GitHub Actions CI/CD.
- Finalize documentation, user guides, and Capacitor Android preparation.

#### 5.2 Tasks & Work Breakdown
- **Task 4.1: End-to-End Playwright Automation**:
  - Test query flows, offline switching, and bookmarks across Chromium, Firefox, and WebKit.
- **Task 4.2: Security & Privacy Verification**:
  - Audit network tab to verify zero external calls, zero telemetry, and zero exposed credentials.
- **Task 4.3: GitHub Pages CI/CD Pipeline**:
  - Configure GitHub Actions workflow to build, test, and deploy static artifacts to GitHub Pages.
- **Task 4.4: Android / Capacitor Validation**:
  - Verify that storage abstraction compiles cleanly against Capacitor SQLite interfaces.
- **Task 4.5: Release Candidate Inspection**:
  - Final audit by project owner and sign-off for public release.

#### 5.3 Acceptance Criteria (Gate 4)
- 100% automated test pass rate across unit, integration, and E2E suites.
- GitHub Pages live deployment operational with clean URL handling.
- Zero security vulnerabilities reported by `npm audit` or automated scanners.
- Project owner signs off on Release Candidate (v1.0.0).
