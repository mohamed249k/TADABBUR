# تَدَبُّر | TADABBUR
## Quran Data Ingestion Report (Phase 2)

**Document Version**: 1.0.0  
**Phase**: Phase 2 — Data Ingestion & Offline Retrieval Engine  
**Status**: Completed & Mathematically Verified  

---

### 1. Source Identification & Provenance

The canonical Quran text for Tadabbur has been acquired directly from the official distribution of the **Tanzil Project**, adhering strictly to the Medina Mushaf / Hafs 'an 'Asim standard.

- **Primary Source Name**: Tanzil Project
- **Official Portal**: [https://tanzil.net/](https://tanzil.net/)
- **Documentation & Downloads**: [https://tanzil.net/pub/download/](https://tanzil.net/pub/download/)
- **License**: Creative Commons Attribution 3.0 License with Verbatim Clause
- **Official Terms Reference**: [https://tanzil.net/docs/Text_License](https://tanzil.net/docs/Text_License)
- **Source Edition**: Tanzil Quran Text (Uthmani, Version 1.1)
- **Numbering Convention**: Standard Kufi / Hafs 'an 'Asim (114 Surahs, exactly 6,236 Ayahs)
- **Acquisition Script**: `scripts/quran/download.ts`
- **Acquisition Timestamp**: November 2026

---

### 2. Acquired Source Files & Checksums

| File Identity | Description | Byte Count | SHA-256 Cryptographic Digest |
| :--- | :--- | :---: | :--- |
| `quran-uthmani.txt` | Raw verbatim Uthmani text with pause marks, sajdah signs, and superscript alefs | 1,396,087 bytes | `6933e133dd56db778c801bf738848454e43648105a151e8d84d86a7cae39ec5f` |
| `quran-simple-clean.txt` | Clean orthographic text without diacritics or pause marks for search indexing | 781,176 bytes | `228df2a717671aeb9d2ff573002bd28d6b3f973f4bc7153554e3a81663d67610` |

---

### 3. Automated Ingestion Pipeline Workflow

The ingestion pipeline is 100% reproducible and governed by automated TypeScript scripts:

```mermaid
flowchart TD
    A["Tanzil Official Endpoints"] -->|scripts/quran/download.ts| B["Raw Files in data/raw/tanzil/"]
    B -->|scripts/quran/validate-source.ts| C{"Structural & Sequence Audit"}
    C -->|Pass 6,236 Invariants| D["scripts/quran/import-quran.ts"]
    D --> E["src/data/canonical/quran-uthmani.json"]
    D --> F["src/data/canonical/quran-search.json"]
    D --> G["src/data/manifests/tanzil-manifest.json"]
    E & F & G -->|scripts/quran/verify-integrity.ts| H{"Final Byte-for-Byte Verification"}
    H -->|100% Match| I["Ready for IndexedDB Seeding"]
```

#### Pipeline Steps:
1. **Acquisition (`scripts/quran/download.ts`)**:
   Fetches raw files via HTTPS directly from Tanzil using verified query parameters (`quranType=uthmani&outType=txt-2&marks=true&sajdah=true&tatweel=true&agree=true`). Records SHA-256 and byte sizes into `data/raw/tanzil/download-receipt.json`.
2. **Validation (`scripts/quran/validate-source.ts`)**:
   Parses both files, asserts 114 Surahs and 6,236 Ayahs, checks sequence continuity, verifies zero empty records, and asserts individual verse counts against canonical Phase 1 metadata.
3. **Canonical Export (`scripts/quran/import-quran.ts`)**:
   Extracts `textUthmani` into `src/data/canonical/quran-uthmani.json`. Extracts `textClean` into `src/data/canonical/quran-search.json`. Resolves Bismillah handling. Compiles `src/data/manifests/tanzil-manifest.json`.
4. **Verification (`scripts/quran/verify-integrity.ts`)**:
   Performs a strict byte-for-byte comparison between raw source lines and canonical JSON records.

---

### 4. Generated Datasets & Manifest Details

| Generated Dataset | Location | Record Count | SHA-256 Digest |
| :--- | :--- | :---: | :--- |
| **Canonical Uthmani** | `src/data/canonical/quran-uthmani.json` | 6,236 | `a20092285122e2ad46cf0fa9e3a6a9bebb51d9ad2fec9005f7786ceea50259f9` |
| **Search Normalized** | `src/data/canonical/quran-search.json` | 6,236 | `ae67fa6c28f090ceec93e7be22cfdb8d03ae099b21f3796d1945bebb75787fcf` |
| **Provenance Manifest** | `src/data/manifests/tanzil-manifest.json` | 1 | Signed metadata with terms of use |

---

### 5. Basmala Architecture & Separation

In strict alignment with the Medina Mushaf tradition and Tanzil specification:
- **Surah 1 (Al-Fatihah)**: Verse 1 is itself the Basmala (`بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ`). `hasBismillahPrefix` is `false`.
- **Surahs 2–114 (except Surah 9)**: Unnumbered Basmala is included on verse 1. In Tanzil, this prefix is stored on the first verse line.
- **Canonical Immutability**: `textUthmani` stores the **exact verbatim text** from Tanzil without dropping a single character or mark.
- **Derived Display Field**: `verseTextWithoutBismillah` is provided as a pre-calculated derived field, allowing UI components to cleanly render the Basmala header banner separately above verse 1 without modifying canonical text or performing runtime string slicing.
- **Surah 9 (At-Tawbah)**: Contains no Basmala. Starts directly with `بَرَآءَةٌ مِّنَ ٱللَّهِ وَرَسُولِهِۦٓ`. `hasBismillahPrefix` is `false`.
- **Special Vocalization Preservation**: Surahs 95 and 97 preserve the initial shaddah (`بِّسْمِ`) required by Medina Mushaf continuous recitation rules.

---

### 6. Validation Audit Conclusion

All automated validation tests pass with zero discrepancies. The Quranic text has been ingested with 100% mathematical and textual fidelity.
