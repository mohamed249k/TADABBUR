# تَدَبُّر | TADABBUR
## Tafsir Digital Editions Licensing & Provenance Review (Phase 2)

**Document Version**: 2.0.0  
**Phase**: Phase 2 — Data Ingestion & Offline Retrieval Engine  
**Lead Auditor**: Senior Data Architect & Compliance Lead  
**Audit Outcome**: **All 3 Classical Sources Formally Quarantined (BLOCKED)**  

---

### 1. The Legal Principle: Classical Authorship vs. Digital Editions

A foundational error in many open-source religious applications is assuming that because a classical Islamic scholar passed away centuries ago (rendering the original intellectual discourse in the public domain), modern digital transcriptions, typography, segmentations, and database dumps can be freely bundled and redistributed without permission.

Modern digital text editions carry distinct legal boundaries:
1. **Critical Editions & Print Rights**: Modern publishing houses (e.g., Dar Ibn Kathir, Dar al-Kutub al-Ilmiyyah, Dar Taybah) hold rights to their critical editing, typographical layout, and verified manuscript comparisons.
2. **Database Compilations & Terms of Service**: Digital repositories that digitized these texts (e.g., Quran.com, King Saud University Electronic Mushaf Project / Ayat, Shamela) govern their database exports under specific terms of service.
3. **Repository Code License Separation**: An open-source GitHub repository (such as `spa5k/tafsir_api` under the MIT license) has a license that covers **only its scraper scripts and JSON schemas**, not the underlying religious texts it scraped from third parties.

---

### 2. Candidate 1: Tafsir Ibn Kathir (`ar-tafsir-ibn-kathir`)

#### 2.1 Upstream Provenance Investigation
- **Identified Upstream Sources**:
  - `quran.com` API endpoints (`api-docs.quran.foundation`).
  - King Saud University (KSU) Electronic Mosshaf Project (*Ayat* at `quran.ksu.edu.sa`).
- **Legal Findings on Quran.com Terms of Service**:
  - Official URL: [https://quran.foundation/terms](https://quran.foundation/terms)
  - Key Term: While Quran Foundation permits building applications that consume content dynamically through its API, **it strictly prohibits the raw redistribution, bulk bundling, database dumping, or sublicensing of its content assets**.
  - Extract: *"You may not sell, sublicense, or redistribute raw API data or 'QF Content' as a bulk dataset or library."*
- **Legal Findings on King Saud University (Ayat) Terms**:
  - Official URL: [https://quran.ksu.edu.sa/](https://quran.ksu.edu.sa/)
  - Key Term: KSU grants a non-exclusive license for personal, non-commercial use of the *Ayat* software application. It does **not** grant third parties the right to extract and redistribute raw SQLite databases as standalone offline bundles in public GitHub repositories without formal institutional written agreement.
- **Specific Print Edition Identity**:
  - The digital transcription in `spa5k/tafsir_api` does not state whether it was transcribed from the Dar Taybah (8-volume) critical edition by Dr. Hikmat al-Bahi, the Dar Ibn Hazm edition, or a legacy unverified text.
- **Audit Decision**:
  - **STATUS: BLOCKED — DIGITAL EDITION REDISTRIBUTION RIGHTS NOT VERIFIED**.
  - **Reasoning**: No verifiable open-source license (such as Creative Commons CC-BY or CC0) or written permission exists authorizing the offline bundling and redistribution of this digital transcription in Tadabbur's public repository.
  - **Action**: Quarantined. Zero Ibn Kathir text is imported or bundled in Phase 2.

---

### 3. Candidate 2: Tafsir Al-Qurtubi (`ar-tafseer-al-qurtubi`)

#### 3.1 Provenance & Data Quality Findings
- **Upstream Source**: Scraped from third-party websites without provenance documentation.
- **Critical Edition**: Unidentified.
- **Data Quality Inaccuracies**:
  - Classical exegesis by Imam Al-Qurtubi (*Al-Jami' li-Ahkam al-Qur'an*) extensively groups legal discussions across multi-verse blocks. The upstream dataset in `spa5k` split verses naively, leaving numerous verses completely blank (`empty_ayahs.json`) or truncated.
- **Audit Decision**:
  - **STATUS: BLOCKED — DIGITAL EDITION REDISTRIBUTION RIGHTS NOT VERIFIED**.
  - **Reasoning**: Absence of digital copyright pedigree and severe data corruption in upstream scrapers.
  - **Action**: Quarantined. Zero Al-Qurtubi text is bundled.

---

### 4. Candidate 3: Tafsir Al-Tabari (`ar-tafsir-al-tabari`)

#### 4.1 Provenance & Data Quality Findings
- **Upstream Source**: Derived from unverified online web scrapers.
- **Critical Edition**: Al-Tabari (*Jami' al-Bayan*) exists in multiple monumental critical editions (such as the 26-volume edition edited by Dr. Abdullah al-Turki, and the Ahmad Shakir edition). The digital transcription in `spa5k` provides no documentation as to which critical apparatus was transcribed.
- **Data Quality & Technical Issues**:
  - Uncompressed text size exceeds 100 MB.
  - Upstream data contains numerous verse misalignments cataloged in `data/known_source_errors.json`.
- **Audit Decision**:
  - **STATUS: BLOCKED — DIGITAL EDITION REDISTRIBUTION RIGHTS NOT VERIFIED**.
  - **Reasoning**: Unverified legal rights, lack of verified print edition provenance, and high rate of data anomalies.
  - **Action**: Quarantined. Zero Al-Tabari text is bundled.

---

### 5. Summary Source Classification Table (Phase 2)

| Source | Edition Key | Legal Status | Quality Status | Phase 2 Action |
| :--- | :--- | :--- | :--- | :--- |
| **Tanzil Quran Text** | `quran-uthmani` | **Approved** (CC-BY 3.0 Verbatim) | 100% Invariants Verified | **Bundled in Core Storage** |
| **Tafsir Ibn Kathir** | `ar-tafsir-ibn-kathir` | **BLOCKED** | Provenance Unverified | **Quarantined (No Content Bundled)** |
| **Tafsir Al-Qurtubi** | `ar-tafseer-al-qurtubi` | **BLOCKED** | High Omission Rate | **Quarantined (No Content Bundled)** |
| **Tafsir Al-Tabari** | `ar-tafsir-al-tabari` | **BLOCKED** | Data Misalignments | **Quarantined (No Content Bundled)** |

---

### 6. Architectural Preparedness for Phase 3

While all three candidate text datasets are legally quarantined, the software architecture is 100% prepared:
1. `IndexedDBTafsirRepository` is fully implemented and tested with range-matching logic.
2. The database schema supports `sourceId`, `surahId`, `fromAyah`, `toAyah`, and volume/page references.
3. The UI presents an explicit scholarly notice informing users that Tafsir sources are quarantined under legal review, ensuring total transparency.
4. **Resolution Roadmap**: In Phase 3, we will investigate acquiring formal written authorization from institutional Islamic digital centers (such as the King Fahd Complex or verified open-access Islamic research portals) or sourcing an accredited CC0/CC-BY digital scholarly edition.
