# تَدَبُّر | TADABBUR
## Project Architecture & Technical Design Document

**Document Version**: 1.0.0  
**Phase**: Phase 1 — Foundation & Architecture  
**Architectural Baseline**: Approved  

---

### 1. Architectural Philosophy & Principles

Tadabbur is designed under strict architectural constraints to ensure longevity, offline reliability, absolute data integrity, and cross-platform reusability:

1. **Separation of Concerns (Clean Architecture)**: The application decouples user interface rendering from domain logic, search processing, and data persistence.
2. **Static-First & Zero-Backend**: The web application executes 100% within the browser client. It requires no Node.js/PHP/Python runtime, no serverless functions, and no cloud database.
3. **Storage Abstraction for Multi-Platform Deployment**: Persistence operations are mediated strictly through abstract repository interfaces (`IQuranRepository`, `ITafsirRepository`, `IPackageRepository`). In the browser, these are backed by **IndexedDB**. In future native Android releases (via Capacitor), these are backed by **Capacitor SQLite** with zero changes to domain or application use cases.
4. **Deterministic Processing**: Zero generative AI, zero stochastic models. All search query parsing, verse boundary validations, and exegesis lookups are deterministic and rule-governed.
5. **Secure by Design**: Complete absence of API keys or secrets in client bundles; cryptographic SHA-256 verification of optional data packages; strict sanitization of any rich text rendering.

---

### 2. High-Level System Architecture

The following diagram illustrates the layered structure of Tadabbur:

```mermaid
flowchart TD
    subgraph Presentation_Layer ["1. Presentation Layer (React + TypeScript)"]
        UI_Search["Search Input & Query Controls"]
        UI_QuranView["Uthmani Quran Verse Viewer"]
        UI_TafsirView["Scholarly Tafsir Viewer & Attribution"]
        UI_PkgMgr["Data Package & Storage Manager"]
        UI_Settings["Localization & User Preferences"]
    end

    subgraph Application_Layer ["2. Application / Use Cases Layer"]
        UC_ResolveQuery["ResolveNaturalQueryUseCase"]
        UC_GetVerses["GetQuranVersesUseCase"]
        UC_GetTafsir["GetTafsirExegesisUseCase"]
        UC_InstallPackage["InstallDataPackageUseCase"]
        UC_VerifyIntegrity["VerifyDataIntegrityUseCase"]
    end

    subgraph Core_Engines ["3. Core Domain Engines & Business Logic"]
        Engine_Parser["Deterministic Query Parser"]
        Engine_Validator["Surah & Ayah Bounds Validator"]
        Engine_TafsirRange["Multi-Verse Range & Gap Resolver"]
        Engine_Normalizer["Arabic / English Search Normalizer"]
    end

    subgraph Repository_Layer ["4. Data Repository Layer (Interfaces & DTOs)"]
        Repo_IQuran["IQuranRepository"]
        Repo_ITafsir["ITafsirRepository"]
        Repo_IPackage["IPackageRepository"]
        Repo_IUser["IUserRepository"]
    end

    subgraph Storage_Adapters ["5. Storage Implementation Adapters"]
        Adapter_IDB["IndexedDB Storage Adapter (Web / GitHub Pages)"]
        Adapter_SQLite["Capacitor SQLite Adapter (Future Android Target)"]
        Adapter_Memory["In-Memory Mock Adapter (Unit & Vitest Suite)"]
    end

    subgraph External_Static ["6. Static Distribution Assets (CDN / Static Host)"]
        Static_Quran["Verbatim Quran Uthmani Dataset (Tanzil JSON)"]
        Static_TafsirManifest["Signed Tafsir Catalog & Manifest"]
        Static_Packages["Optional Sharded Tafsir Packages (.json.gz / .bin)"]
    end

    UI_Search --> UC_ResolveQuery
    UI_QuranView --> UC_GetVerses
    UI_TafsirView --> UC_GetTafsir
    UI_PkgMgr --> UC_InstallPackage

    UC_ResolveQuery --> Engine_Parser
    UC_ResolveQuery --> Engine_Validator
    UC_GetTafsir --> Engine_TafsirRange
    Engine_Parser --> Engine_Normalizer

    UC_GetVerses --> Repo_IQuran
    UC_GetTafsir --> Repo_ITafsir
    UC_InstallPackage --> Repo_IPackage
    UC_InstallPackage --> UC_VerifyIntegrity

    Repo_IQuran --> Adapter_IDB
    Repo_ITafsir --> Adapter_IDB
    Repo_IPackage --> Adapter_IDB
    Repo_IQuran -.-> Adapter_SQLite
    Repo_ITafsir -.-> Adapter_SQLite
    Repo_IQuran -.-> Adapter_Memory

    Adapter_IDB <--> External_Static
```

---

### 3. Detailed Layer Responsibilities

#### Layer 1: Presentation Layer (`src/presentation/` or `src/ui/`)
- **Technology**: React 18/19, TypeScript, modern modular CSS with RTL/LTR directional support.
- **Responsibilities**:
  - Render search input bars with autosuggestion and query error indicators.
  - Render authentic Arabic typography using standard web fonts for Uthmani script (Amiri Quran / KFGQPC fonts).
  - Display responsive Tafsir commentary blocks, scholarly attribution badges, and verse range indicators.
  - Present progress bars and integrity status indicators for package downloads.
- **Strict Boundary Rule**: Presentation components must **NEVER** issue direct database calls, parse raw query strings directly, or fetch network datasets. All interactions flow through Application Use Cases via clean React hooks.

#### Layer 2: Application / Use Cases Layer (`src/application/`)
- **Technology**: Pure TypeScript.
- **Responsibilities**:
  - Orchestrate domain engines and repository interfaces to fulfill user interactions.
  - Coordinates `ResolveNaturalQueryUseCase`: accepts a raw string query, delegates to `QueryParser`, validates boundaries with `SurahValidator`, and returns a structured `QueryResult`.
  - Coordinates `GetTafsirExegesisUseCase`: accepts Surah and Ayah numbers, queries the active repository, detects multi-verse groupings via `TafsirRangeResolver`, and formats the response for display.
  - Coordinates `InstallDataPackageUseCase`: streams package data, verifies SHA-256 checksums, and executes atomic batch insertion into local storage.

#### Layer 3: Core Domain Engines (`src/core/`)
- **Technology**: Zero-dependency, pure TypeScript.
- **Components**:
  - `DeterministicQueryParser`: Implements a deterministic finite-state tokenizer and pattern matcher for Arabic/English Surah references and Ayah ranges.
  - `SurahValidator`: Holds the immutable metadata dictionary of all 114 Surahs (canonical names, transliterations, total verse counts, revelation types).
  - `TafsirRangeResolver`: Implements the range-search algorithm `(from_ayah <= target AND to_ayah >= target)` to reliably resolve multi-verse classical entries and identify gaps.
  - `TextNormalizer`: Implements diacritic stripping and orthographic letter unification strictly for query matching, leaving original text untouched.

#### Layer 4: Data Repository Layer (`src/domain/repositories/`)
- **Technology**: TypeScript Interfaces & Domain Transfer Objects (DTOs).
- **Core Interfaces**:
  ```typescript
  export interface IQuranRepository {
    getSurahMetadata(surahNumber: number): Promise<SurahMetadata>;
    getAllSurahs(): Promise<SurahMetadata[]>;
    getAyah(surahNumber: number, ayahNumber: number): Promise<AyahRecord>;
    getAyahsRange(surahNumber: number, fromAyah: number, toAyah: number): Promise<AyahRecord[]>;
    getAyahsList(surahNumber: number, ayahNumbers: number[]): Promise<AyahRecord[]>;
  }

  export interface ITafsirRepository {
    getActiveSource(): Promise<TafsirSourceMetadata>;
    setActiveSource(sourceSlug: string): Promise<void>;
    getAvailableSources(): Promise<TafsirSourceMetadata[]>;
    getTafsirEntry(sourceSlug: string, surahNumber: number, ayahNumber: number): Promise<TafsirEntryResult | null>;
    getTafsirEntriesForRange(sourceSlug: string, surahNumber: number, fromAyah: number, toAyah: number): Promise<TafsirEntryResult[]>;
  }

  export interface IPackageRepository {
    getInstalledPackages(): Promise<InstalledPackageRecord[]>;
    getPackageCatalog(): Promise<PackageManifestEntry[]>;
    installPackage(packageData: ArrayBuffer, manifest: PackageManifestEntry): Promise<void>;
    removePackage(packageId: string): Promise<void>;
    verifyPackageIntegrity(packageId: string): Promise<boolean>;
  }
  ```

#### Layer 5: Storage Adapters (`src/infrastructure/storage/`)
- **Technology**: Native browser `IndexedDB` (using modern Promise-based wrappers like `idb`), in-memory storage for Vitest, and Capacitor SQLite for native Android.
- **Responsibilities**:
  - Translate generic repository queries into indexed database operations.
  - Manage database migrations, schema version upgrades, and transactional rollbacks.

---

### 4. Technology Stack Justification

| Technology | Selected Version | Architectural Justification |
| :--- | :--- | :--- |
| **TypeScript** | `^5.6` | Enforces compile-time type safety across domain entities, prevents null-pointer runtime crashes, and provides explicit contracts for data parsers. |
| **Vite** | `^6.0` | Ultra-fast development server, native ES modules, optimized rollup builds, and clean configuration for static relative base paths on GitHub Pages. |
| **React** | `^18.3` / `^19.0` | Declarative UI, mature ecosystem, exceptional RTL/LTR direction switching, and lightweight component re-rendering. |
| **IndexedDB** | Native W3C Standard | Required for storing 20MB–100MB+ classical scholarly texts locally. LocalStorage is strictly capped at ~5MB, which is insufficient for classical exegeses. |
| **Service Worker** | Standard Cache API | Ensures 100% offline functionality, caching the static HTML/JS/CSS assets and static base datasets. |
| **Vitest** | `^2.1` | Native Vite test runner with in-memory execution, fast feedback loops, and first-class TypeScript support for unit tests. |

---

### 5. Static Hosting Compatibility (GitHub Pages)

To guarantee flawless deployment on GitHub Pages without requiring server routing or rewrite rules:

1. **Relative Asset Paths**: The Vite build configuration is pinned to relative asset resolution:
   ```typescript
   // vite.config.ts
   export default defineConfig({
     base: './', // Ensures assets load correctly under https://<username>.github.io/<repo-name>/
     build: {
       outDir: 'dist',
       assetsDir: 'assets',
       sourcemap: true,
     }
   });
   ```
2. **Hash-Based or Route-Free State**: Search and navigation operate either via in-app state or HashRouter (`/#/surah/2/ayah/255`), preventing `404 Not Found` errors when users refresh deep links on static hosts.
3. **Zero Dynamic Backend Dependency**: No `/api/*` endpoints exist in the architecture. All data queries are executed against browser-local IndexedDB stores or fetched from static, pre-compiled JSON files located in the static asset directory.

---

### 6. Android Compatibility Architecture (Capacitor Readiness)

The transition from a web SPA to a native Android application will be achieved without rewriting core application logic:

```mermaid
flowchart LR
    subgraph Shared_Core ["100% Shared TypeScript Core"]
        Domain["Domain Entities & Parsers"]
        Application["Application Use Cases"]
        Presentation["React UI Components"]
        Repo_Interfaces["Repository Interfaces"]
    end

    subgraph Web_Platform ["Web Runtime (GitHub Pages)"]
        Repo_Interfaces --> IDB_Impl["IndexedDB Storage Adapter"]
        IDB_Impl --> Browser_Storage["Browser IndexedDB"]
    end

    subgraph Android_Platform ["Android Runtime (Capacitor)"]
        Repo_Interfaces --> SQLite_Impl["Capacitor SQLite Adapter"]
        SQLite_Impl --> Native_SQLite["Native Android SQLite Database"]
    end
```

**Key Advantages of this Decoupling**:
- The deterministic search parser, bounds validator, and use cases are completely decoupled from the runtime platform.
- On Android, the `Capacitor SQLite` plugin reads pre-populated SQLite database files directly from device storage, completely bypassing IndexedDB size or quota limitations.

---

### 7. Data Flow & Transaction Lifecycle

The sequence below illustrates the complete lifecycle of a user query:

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as Presentation (React)
    participant UC as ResolveQueryUseCase
    participant Parser as QueryParser Engine
    participant Validator as SurahValidator
    participant QuranRepo as QuranRepository
    participant TafsirRepo as TafsirRepository
    participant IDB as IndexedDB Storage

    User->>UI: Enters "تفسير الآية 10 من سورة البقرة"
    UI->>UC: execute(queryText)
    UC->>Parser: parse(queryText)
    Parser->>Parser: Normalize text & extract entities
    Parser-->>UC: ParsedTokens(surahName="البقرة", ayahs=[10])
    UC->>Validator: validate(surahName, ayahs)
    Validator-->>UC: ValidatedTarget(surahId=2, ayahs=[10])
    
    par Fetch Verse & Tafsir concurrently
        UC->>QuranRepo: getAyah(2, 10)
        QuranRepo->>IDB: query("ayahs", [2, 10])
        IDB-->>QuranRepo: UthmaniAyahRecord
        QuranRepo-->>UC: AyahDTO
    and
        UC->>TafsirRepo: getTafsirEntry("ibn-kathir", 2, 10)
        TafsirRepo->>IDB: queryRange("tafsir_entries", surah=2, ayah=10)
        IDB-->>TafsirRepo: TafsirEntryRecord
        TafsirRepo-->>UC: TafsirEntryDTO
    end

    UC-->>UI: CompleteQueryResult(Verse, Tafsir, Attribution)
    UI-->>User: Render Uthmani Verse + Exegesis + Attribution Card
```
