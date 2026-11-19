# تَدَبُّر | TADABBUR
## Comprehensive Project Overview

---

### 1. Executive Summary

**Tadabbur (تَدَبُّر)** is an open-source, client-side, Arabic-first web application designed to serve as an authoritative, authentic, and offline-capable Quran Tafsir Assistant. 

The application enables users to input natural language queries in Arabic or English specifying a Quranic Surah (chapter) and one or more Ayah (verse) numbers, and deterministically retrieves:
1. The authentic, immutable Quranic verse text in the original Uthmani script.
2. The corresponding original classical scholarly exegesis (Tafsir) text from accredited sources.
3. Explicit academic attribution detailing the author, canonical book title, and source edition metadata.
4. Clear verse-range context and edition notes.

Tadabbur operates with zero server-side dependencies, zero generative AI components, and zero commercial API lock-ins. It is designed from its architectural inception to be hosted on static platforms such as GitHub Pages and to be packaged seamlessly as a native Android application via Capacitor without altering core domain or business logic.

---

### 2. Product Vision & Principles

#### 2.1 The Guiding Principle: Absolute Faithfulness to Sources
Islamic scholarly exegesis is a centuries-old sacred science governed by rigorous methodologies (*usūl al-tafsīr*). The primary design philosophy of Tadabbur is **uncompromising textual fidelity**:
- **Zero Hallucination**: Tadabbur contains **NO Large Language Models (LLMs)**, generative neural networks, automated summarizers, or paraphrasing engines.
- **Original Source Exclusivity**: The application presents strictly verified, verbatim classical texts.
- **Explicit Omissions**: If an exegesis for a specific verse is omitted, grouped with another verse, or unavailable in a given edition, the system explicitly reports that the commentary is unavailable or directs the user to the grouped parent verse. It **never** fabricates, substitutes, or interpolates text.
- **Textual Immutability**: The Quranic text is treated as sacred, immutable data. No script simplification, character alteration, or text normalization is performed on the canonical Uthmani display string.

#### 2.2 Core Product Identity
- **Name**: Tadabbur | تَدَبُّر (Derived from Surah Sad 38:29: *كِتَابٌ أَنزَلْنَاهُ إِلَيْكَ مُبَارَكٌ لِّيَدَّبَّرُوا آيَاتِهِ* — "[This is] a blessed Book which We have revealed to you, [O Muhammad], that they might reflect upon its verses").
- **Primary Interface Language**: Arabic (العربية) — fully optimized RTL typography and layout.
- **Secondary Interface Language**: English — complete LTR layout and localized metadata.
- **Platform Strategy**: Progressive Web App (PWA) static deployment, with architectural readiness for native Android compilation.

---

### 3. Target Audience & Use Cases

#### 3.1 Target Personas
1. **The Daily Quran Reader & Reflective Learner**:
   - Seeks rapid, reliable clarification of verses encountered during daily recitation or prayer without navigating cluttered ad-supported websites.
2. **The Student of Islamic Knowledge (*Talib 'Ilm*)**:
   - Requires exact classical commentaries (Ibn Kathir, Al-Qurtubi, Al-Tabari) with precise verse alignment, scholarly cross-references, and zero synthetic distortion.
3. **The Non-Arabic Speaker & Global Researcher**:
   - Needs an intuitive English interface that accurately recognizes transliterated Surah names and provides scholarly English navigation while displaying the original Arabic texts.
4. **The Offline & Privacy-Conscious User**:
   - Demands full offline capability (e.g., during travel, retreats/I'tikaf, or in areas with limited connectivity) with no tracking, telemetry, or remote telemetry logging.

#### 3.2 Typical Query Scenarios
- Single Ayah retrieval: `"تفسير الآية 255 من سورة البقرة"`, `"Explain Al-Baqarah verse 255"`, `"البقرة 10"`
- Continuous verse range retrieval: `"تفسير الآيات 13-15 من سورة آل عمران"`, `"Al-Imran 13-15"`
- Discontinuous Ayah list retrieval: `"النساء 5 و7 و9"`, `"An-Nisa 5, 7, 9"`
- Direct coordinate notation: `"2:255"`, `"سورة 18 آية 10"`

---

### 4. Key Functional Capabilities

| Feature Domain | Capability Description |
| :--- | :--- |
| **Deterministic Natural Language Parser** | Resolves Arabic and English Surah names, common phonetic transliterations, historical Surah aliases, Western and Arabic-Indic numerals, single verses, continuous ranges, and discrete verse lists. |
| **Uthmani Quran Engine** | Renders verified Uthmani script sourced directly from the Tanzil Project, with strict verse bounds validation (preventing out-of-range queries). |
| **Scholarly Tafsir Engine** | Resolves verse-aligned classical Tafsir entries. Accurately identifies and handles multi-verse groupings (e.g., commentary covering verses 1–7 as a single block). |
| **Data Package Manager** | Manages local storage (IndexedDB) for optional downloadable scholarly editions (e.g., Al-Qurtubi, Al-Tabari) with cryptographic SHA-256 integrity verification. |
| **Zero-Network Offline Mode** | Full Service Worker caching of application assets and local database querying, ensuring complete functionality without internet access. |
| **Scholarly Attribution Matrix** | Displays academic attribution: author name, classical book title, original publication/manuscript details, and digital transcription license. |
| **User Personalization** | Local-only persistence of user bookmarks, reading history, preferred font size, and selected Tafsir source. |

---

### 5. Explicit System Exclusions (Out of Scope)

To preserve the application's integrity, performance, and legal compliance, the following items are **strictly excluded**:
1. **Generative AI & LLMs**: No OpenAI, Anthropic, Gemini, local Ollama, or synthetic text generation pipelines.
2. **Dynamic Backend Services**: No Node.js runtime, Python server, PHP API, or cloud database in production.
3. **Proprietary & Unverified Datasets**: No bundling of copyrighted modern translations or unverified digital transcriptions lacking explicit distribution provenance.
4. **Third-Party Telemetry & Advertising**: No Google Analytics, tracking pixels, or monetization scripts.
5. **Community Social Feeds**: No user forums, comment sections, or social sharing networks within the core reading experience.
6. **Audio Streaming Services**: High-bandwidth audio recitation streaming is excluded from the initial scope to prioritize offline textual exegesis.

---

### 6. Architectural Foundation Summary

Tadabbur adopts a clean, layered client-side architecture:
- **Presentation Layer**: React (with TypeScript), providing accessible, responsive, RTL/LTR UI.
- **Application Layer**: Use cases coordinating query parsing, validation, and exegesis retrieval.
- **Domain Layer**: Immutable business models, deterministic parser, and validation rules.
- **Infrastructure / Data Layer**: Repository pattern with swappable adapters:
  - Web target: `IndexedDB` adapter for high-capacity local storage.
  - Future Android target: `Capacitor SQLite` adapter reusing 100% of the domain and application logic.

---

### 7. Governance & Quality Standard

- Every dataset included in the project must pass an explicit **Data Provenance and License Verification Audit**.
- Unverified datasets are designated `BLOCKED` and excluded from release bundles until their scholarly and legal pedigree is verified.
- The project is governed by strict automated testing across parser accuracy, data integrity, and range retrieval consistency.
