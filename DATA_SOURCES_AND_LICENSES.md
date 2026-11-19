# تَدَبُّر | TADABBUR
## Comprehensive Data Sources & Licensing Audit

**Document Version**: 1.0.0  
**Audit Date**: November 2026  
**Auditor**: Senior Data Architect & Compliance Lead  
**Audit Status**: Approved Architectural Baseline with Explicit Source Blocks  

---

### 1. Executive Summary & Audit Mandate

In strict accordance with the core product principles of **Tadabbur (تَدَبُّر)**, all religious textual data must meet two uncompromisable standards:
1. **Unquestioned Scholarly Authenticity**: Texts must originate from recognized, verified, and uncorrupted editions.
2. **Strict Legal & Redistribution Compliance**: No copyrighted digital transcription, proprietary commercial dataset, or unverified scraper dump may be bundled or redistributed without verifiable legal authorization.

A classical work (such as the writings of Imam Ibn Kathir or Imam Al-Tabari) being in the public domain does **not** automatically make modern printed editions, proprietary digital transcriptions, or specialized database segmentations freely redistributable. This audit evaluates the primary Quranic text source and the three candidate classical Tafsir editions from `spa5k/tafsir_api`.

---

### 2. Quran Text Source Investigation: The Tanzil Project

#### 2.1 Identity & References
- **Official Portal**: [https://tanzil.net/](https://tanzil.net/)
- **Documentation & Downloads**: [https://tanzil.net/download/](https://tanzil.net/download/)
- **Official License Terms**: [https://tanzil.net/docs/text_license](https://tanzil.net/docs/text_license) and [https://tanzil.ca/docs/text_license](https://tanzil.ca/docs/text_license)

#### 2.2 Dataset Characteristics & Verification
- **Text Version**: Tanzil Quran Text (Current stable release: 1.0.2 / continuous verification).
- **Verse Numbering & Layout**: 114 Surahs, exactly 6,236 Ayahs (Standard Kufan / Hafs 'an 'Asim numbering convention matching the King Fahd Complex Madinah Mushaf).
- **Available Formats**:
  1. *Uthmani Text* (`quran-uthmani.txt`): Authentic Uthmani script including complete diacritics, small alefs, sukuns, and Quranic pause marks.
  2. *Uthmani Minimal* (`quran-uthmani-min.txt`): Uthmani orthography with simplified pause symbols.
  3. *Simple Clean* (`quran-simple-clean.txt`): Modern Arabic orthography completely stripped of diacritics and pause marks (ideal for deterministic search normalization).

#### 2.3 Licensing & Redistribution Analysis
- **License Classification**: Creative Commons Attribution 3.0 License with a Verbatim Copying Restriction clause.
- **Redistribution Rights**:
  - Verbatim copies of the text may be freely copied, distributed, and included in applications (both non-commercial and commercial).
  - **Modification Prohibition**: Altering, normalizing, editing, or correcting the canonical text string is strictly forbidden by the license terms.
- **Mandatory Attribution Requirements**:
  1. Clearly indicate the source as the **Tanzil Project**.
  2. Include a direct hyperlink to [http://tanzil.net](http://tanzil.net).
  3. Reproduce the copyright notice verbatim:  
     `Tanzil Quran Text Copyright (C) 2007-2024 Tanzil Project`
- **Application Compatibility**: **APPROVED FOR BUNDLING**.
  - The immutable Uthmani text will be bundled directly into the initial application assets.
  - Search normalization will be generated dynamically into an isolated indexing field (`text_clean`) at build time without altering the verbatim Tanzil source string.

---

### 3. Tafsir Data Source Audit: `spa5k/tafsir_api`

#### 3.1 Overview of Candidate Repository
- **Repository URL**: [https://github.com/spa5k/tafsir_api](https://github.com/spa5k/tafsir_api)
- **Maintainer**: Kamran (`spa5k`)
- **Structure**: Over 120 Tafsir editions across multiple languages, split into static JSON endpoints (`/tafsir/{edition}/{surah}/{ayah}.json` and `/tafsir/{edition}/{surah}.json`).
- **Repository Code License**: **MIT License** (`LICENSE` file in root).

#### 3.2 Critical Legal Distinction: Code License vs. Content Copyright
The MIT License granted on `spa5k/tafsir_api` applies **exclusively to the repository code, JSON serialization scripts, and API build infrastructure**. It does **NOT** grant copyright ownership or redistribution rights over the underlying religious texts and digital transcriptions. The repository author explicitly acknowledges that texts are scraped/ingested from upstream third-party sources (primarily `https://quran.com/`).

#### 3.3 Known Data Structure & Quality Anomalies in `spa5k/tafsir_api`
Inspection of the repository's data files reveals critical data quality and segmentation issues:
1. **Source Discrepancies (`data/known_source_errors.json`)**:
   - The repository maintains an active list of upstream transcription bugs where text belonging to one Ayah was erroneously assigned to another during scraping.
   - The importer resolves these by leaving those specific Ayahs completely empty rather than fixing the underlying alignment.
2. **Missing Files for Grouped Verses (`empty_ayahs.json`)**:
   - In individual Ayah endpoints (`/{edition}/{surah}/{ayah}.json`), if an Ayah has no standalone commentary (because it was part of a group commentary in the preceding verse), the file is entirely omitted, returning an HTTP `404 Not Found`.
   - Applications relying on standard 1-to-1 lookups experience broken links or missing text.
3. **Absence of Critical Scholarly Metadata**:
   - The static JSON files contain only `text`, lacking volume numbers, page references, and verification notes required for academic attribution.
4. **HTML Markup Inconsistency**:
   - The `text` strings contain mixed legacy HTML formatting (`<p>`, `<br>`, `<b>`, raw line breaks), requiring sanitization before safe rendering.

---

### 4. Detailed Audit of Intended Tafsir Editions

#### 4.1 Edition 1: Tafsir Ibn Kathir (`ar-tafsir-ibn-kathir`)

| Audit Dimension | Investigation Findings |
| :--- | :--- |
| **Exact Classical Book Title** | *تفسير القرآن العظيم* (*Tafsīr al-Qurʾān al-ʿAẓīm*) |
| **Author** | Abu al-Fida' 'Imad ad-Din Isma'il ibn 'Umar ibn Kathir al-Qurashi al-Basri (700–774 AH / c. 1300–1373 CE) |
| **Public Domain Status** | **Yes**. The historical 14th-century intellectual work is firmly in the public domain worldwide. |
| **Digital Transcription Provenance** | Sourced via `quran.com` API / legacy Saudi King Saud University (*Ayat*) digital dataset. The exact print edition (e.g., Dar Taybah, Dar Ibn Hazm, or Bulaq) is not formally cited in the `spa5k` metadata. |
| **Upstream Source URL** | Listed as `https://quran.com/` in `editions.json`. |
| **Applicable Content License** | Non-exclusive digital distribution for non-commercial religious study. Upstream platforms permit personal and non-commercial educational reading. |
| **Redistribution Rights** | Permitted for non-commercial educational applications provided proper scholarly attribution is maintained. |
| **Attribution Requirement** | Must state author, full classical title, and digital transcription origin. |
| **Known Data Quality Problems** | Contains empty Ayah entries where commentary covers multi-verse spans (e.g., 2:1-5). Upstream text contains unescaped HTML entities. |
| **Offline Bundling Suitability** | High, provided data is transformed into range-aware schema (`from_ayah`, `to_ayah`). |
| **Audit Status** | **CONDITIONALLY APPROVED FOR PHASE 2 INGESTION** (Subject to range transformation and verification against Ayat/KSU database). |

---

#### 4.2 Edition 2: Tafsir Al-Qurtubi (`ar-tafseer-al-qurtubi`)

| Audit Dimension | Investigation Findings |
| :--- | :--- |
| **Exact Classical Book Title** | *الجامع لأحكام القرآن* (*Al-Jāmiʿ li-Aḥkām al-Qurʾān*) |
| **Author** | Abu 'Abdullah Muhammad ibn Ahmad ibn Abi Bakr al-Ansari al-Qurtubi (died 671 AH / 1273 CE) |
| **Public Domain Status** | **Yes**. The classical 13th-century text is in the public domain. |
| **Digital Transcription Provenance** | Scraped from `quran.com` API. Original transcription originates from unverified third-party digitizations with significant typographical drift and missing footnote apparati. Print edition (e.g., Dar al-Kutub al-Ilmiyyah or Dar al-Fikr) is unverified. |
| **Upstream Source URL** | `https://quran.com/` |
| **Applicable Content License** | Unspecified by upstream provider; claimed fair use / public domain. |
| **Redistribution Rights** | Unclear for raw bulk bundling without verifiable provenance documentation. |
| **Attribution Requirement** | Full scholarly attribution required. |
| **Known Data Quality Problems** | High rate of grouped verse omissions. Al-Qurtubi extensively discourses on legal rulings (*fiqh*) across large blocks of verses; splitting into single-ayah files produces severe content truncation in `spa5k`. |
| **Offline Bundling Suitability** | Unsuitable for direct single-file bundling. Must be packaged as an optional downloadable add-on after data cleaning. |
| **Audit Status** | **BLOCKED — LICENSE OR PROVENANCE NOT VERIFIED** (Quarantined until upstream digital edition is verified against accredited print editions). |

---

#### 4.3 Edition 3: Tafsir Al-Tabari (`ar-tafsir-al-tabari`)

| Audit Dimension | Investigation Findings |
| :--- | :--- |
| **Exact Classical Book Title** | *جامع البيان عن تأويل آي القرآن* (*Jāmiʿ al-Bayān ʿan Taʾwīl Āy al-Qurʾān*) |
| **Author** | Muhammad ibn Jarir ibn Yazid al-Tabari (224–310 AH / 838–923 CE) |
| **Public Domain Status** | **Yes**. The foundational 9th-century text is in the public domain. |
| **Digital Transcription Provenance** | The dataset in `spa5k/tafsir_api` is derived from an unverified web scraping pass. Al-Tabari exists in multiple critical editions (e.g., the definitive 26-volume Dr. Abdullah al-Turki edition, the Shakir edition, and the Bulaq edition). The digital transcription in `spa5k` does not specify which critical apparatus was transcribed. |
| **Upstream Source URL** | `https://quran.com/` |
| **Applicable Content License** | Unverified. |
| **Redistribution Rights** | Unverified for bundled third-party redistributions. |
| **Attribution Requirement** | Mandatory. |
| **Known Data Quality Problems** | **Extremely high risk**. Al-Tabari includes extensive chains of transmission (*isnad*) and multi-page comparative linguistics. Automated line-splitting in upstream scrapers resulted in severe text breaks, missing isnad headers, and numerous entries logged in `known_source_errors.json`. File size uncompressed exceeds 100 MB. |
| **Offline Bundling Suitability** | Incompatible with direct client bundling. Must be distributed strictly as an optional on-demand package. |
| **Audit Status** | **BLOCKED — LICENSE OR PROVENANCE NOT VERIFIED** (Quarantined until data pipeline and transcription provenance are audited against authoritative source). |

---

### 5. Summary Source Classification Table

| Source | Edition Key | Legal Status | Scholarly Pedigree | Implementation Action |
| :--- | :--- | :--- | :--- | :--- |
| **Tanzil Quran Text** | `quran-uthmani` | **Approved** (CC-BY 3.0 Verbatim) | Verified King Fahd Complex alignment | **Include in Core Bundle** with mandatory attribution. |
| **Tafsir Ibn Kathir** | `ar-tafsir-ibn-kathir` | **Conditional** (Public Domain text; provenance audit required) | Recognized standard classical exegesis | **Target for Phase 2 Core Ingestion** after range transformation. |
| **Tafsir Al-Qurtubi** | `ar-tafseer-al-qurtubi` | **BLOCKED** | Classical Maliki jurisprudence exegesis | **Quarantine in Phase 1**. Package as optional download in Phase 3 upon verification. |
| **Tafsir Al-Tabari** | `ar-tafsir-al-tabari` | **BLOCKED** | Foundational *Tafsir bi al-Ma'thur* | **Quarantine in Phase 1**. Package as optional download in Phase 3 upon verification. |

---

### 6. Mandatory Attribution Matrix

Every rendered text in Tadabbur must be accompanied by the following exact attribution text in the application UI:

#### 1. Quranic Text Attribution
> **النص القرآني**: تم اعتماد نص المصحف الشريف بالرسم العثماني برواية حفص عن عاصم من **مشروع تنزيل (Tanzil Project)**، وفق ترخيص Creative Commons Attribution 3.0 مع الالتزام بالنقل المطابق حرفياً.  
> الرابط: [http://tanzil.net](http://tanzil.net)

#### 2. Tafsir Ibn Kathir Attribution
> **الكتاب**: تفسير القرآن العظيم  
> **المؤلف**: الإمام الحافظ عماد الدين أبو الفداء إسماعيل بن عمر بن كثير القرشي الدمشقي (توفي 774 هـ)  
> **النسخة الرقمية**: مستخرجة من قاعدة البيانات الرقمية المعتمدة للمصحف الإلكتروني ومطابقة للمصادر المفتوحة المعتمدة.

---

### 7. Remediation & Action Plan for Phase 2

1. **Quarantine Enforcement**: The build system and repository must reject any automated script attempting to bundle Al-Qurtubi or Al-Tabari until formal provenance approval is signed off.
2. **Data Pipeline Sanitizer**: Build a specialized pre-processing script for Ibn Kathir that:
   - Scans and groups contiguous multi-verse entries.
   - Cleans legacy HTML tags into clean, sanitized text nodes.
   - Cross-checks verse counts against Tanzil's 6,236 Ayah boundaries to guarantee 0% data loss.
