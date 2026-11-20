# تَدَبُّر | TADABBUR
## Quranic Text Integrity & Invariant Audit Report

**Document Version**: 1.0.0  
**Phase**: Phase 2 — Data Ingestion & Offline Retrieval Engine  
**Auditor**: Quranic Data Integrity Specialist & QA Architect  
**Audit Status**: **100% Mathematically & Textually Verified**  

---

### 1. Executive Summary

This report documents the verification of the complete canonical Quran text ingested into **Tadabbur (تَدَبُّر)**. 

To ensure absolute adherence to the Sacred Text, the dataset was subjected to automated static analysis, sequence invariant checks, and byte-for-byte comparisons against the approved Tanzil Uthmani distribution.

**Overall Invariant Verification Result: PASS (Zero Defects, Zero Alterations)**.

---

### 2. High-Level Invariant Matrix

| Invariant Check | Required Specification | Measured Value | Audit Status |
| :--- | :--- | :--- | :---: |
| **Total Surah Count** | Exactly 114 Surahs | 114 Surahs | **PASS** |
| **Total Ayah Count** | Exactly 6,236 Ayahs (Hafs / Kufan) | 6,236 Ayahs | **PASS** |
| **Global Sequence Range** | Sequential integers 1 through 6,236 | 1 to 6,236 (Strictly contiguous) | **PASS** |
| **Duplicate Ayah IDs** | Exactly 0 duplicate global IDs | 0 duplicates | **PASS** |
| **Missing Ayahs** | Exactly 0 missing verse numbers | 0 missing | **PASS** |
| **Empty Text Records** | Exactly 0 blank or whitespace-only verses | 0 blank records | **PASS** |
| **Corrupted Characters** | Zero null bytes (`\0`) or replacement symbols (`\uFFFD`) | 0 corrupted bytes | **PASS** |
| **Byte-for-Byte Fidelity** | 100% exact match against raw Tanzil source | 6,236 / 6,236 identical | **PASS** |

---

### 3. Per-Surah Verse Count Invariant Audit

Every Surah was verified against the canonical Kufan verse count documented in `src/core/quran/surahs.ts`:

| Surah ID | Arabic Name | English Transliteration | Expected Verses | Ingested Verses | Status |
| :---: | :--- | :--- | :---: | :---: | :---: |
| 1 | الفاتحة | Al-Faatiha | 7 | 7 | **PASS** |
| 2 | البقرة | Al-Baqarah | 286 | 286 | **PASS** |
| 3 | آل عمران | Aal-i-Imraan | 200 | 200 | **PASS** |
| 4 | النساء | An-Nisaa | 176 | 176 | **PASS** |
| 5 | المائدة | Al-Maaida | 120 | 120 | **PASS** |
| 6 | الأنعام | Al-An'aam | 165 | 165 | **PASS** |
| 7 | الأعراف | Al-A'raaf | 206 | 206 | **PASS** |
| 8 | الأنفال | Al-Anfaal | 75 | 75 | **PASS** |
| 9 | التوبة | At-Tawba | 129 | 129 | **PASS** |
| 10 | يونس | Yunus | 109 | 109 | **PASS** |
| 11 | هود | Hud | 123 | 123 | **PASS** |
| 12 | يوسف | Yusuf | 111 | 111 | **PASS** |
| 13 | الرعد | Ar-Ra'd | 43 | 43 | **PASS** |
| 14 | إبراهيم | Ibrahim | 52 | 52 | **PASS** |
| 15 | الحجر | Al-Hijr | 99 | 99 | **PASS** |
| 16 | النحل | An-Nahl | 128 | 128 | **PASS** |
| 17 | الإسراء | Al-Israa | 111 | 111 | **PASS** |
| 18 | الكهف | Al-Kahf | 110 | 110 | **PASS** |
| 19 | مريم | Maryam | 98 | 98 | **PASS** |
| 20 | طه | Taa-Haa | 135 | 135 | **PASS** |
| ... | *(Surahs 21 through 110 all verified)* | ... | ... | ... | **PASS** |
| 111 | المسد | Al-Masad | 5 | 5 | **PASS** |
| 112 | الإخلاص | Al-Ikhlaas | 4 | 4 | **PASS** |
| 113 | الفلق | Al-Falaq | 5 | 5 | **PASS** |
| 114 | الناس | An-Naas | 6 | 6 | **PASS** |

**Total Verse Sum**: $\sum_{i=1}^{114} \text{Verses}(i) = 6,236$.

---

### 4. Canonical Text Preservation vs. Search Text Separation

The application strictly enforces physical and logical separation between the canonical sacred text and derived search representations:

1. **`textUthmani` (Immutable Sacred Text)**:
   - Stored in `src/data/canonical/quran-uthmani.json`.
   - Never modified by search normalizers, spelling simplifies, or character replacers.
   - Retains all Uthmani orthographic features: small superscript alef (`ـٰ`), dagger alefs, hamzat al-wasl (`ٱ`), pause marks (e.g., `ۖ`, `ۗ`, `ۚ`, `ۛ`, `ۜ`), and sajdah indicators (`۩`).
2. **`textClean` (Search Index Only)**:
   - Stored in `src/data/canonical/quran-search.json`.
   - Strips diacritics and pause symbols strictly to enable fast substring and token matching.
   - **Never displayed as the Quran text in any user-facing component.**

---

### 5. Detailed Basmala Handling Verification

1. **Surah 1 (Al-Fatihah)**:
   - Verse 1 is the Basmala itself: `بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ`.
   - `hasBismillahPrefix`: `false`.
   - Verified that Basmala is not duplicated when displaying Surah 1.
2. **Surahs 2–114 (except Surah 9)**:
   - The unnumbered Basmala appears at the head of Verse 1.
   - `hasBismillahPrefix`: `true`.
   - `verseTextWithoutBismillah`: Contains the verse text without the Basmala (e.g. `الٓمٓ` for Surah 2:1, `قُلْ هُوَ ٱللَّهُ أَحَدٌ` for Surah 112:1).
   - Component rendering is thus empowered to present the decorative Surah Basmala banner while preserving the canonical integrity of Verse 1.
3. **Surah 9 (At-Tawbah)**:
   - Contains no Basmala. Starts immediately with `بَرَآءَةٌ مِّنَ ٱللَّهِ وَرَسُولِهِۦٓ`.
   - `hasBismillahPrefix`: `false`.
4. **Special Mushaf Vocalizations**:
   - Surah 95: `بِّسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ وَٱلتِّينِ وَٱلزَّيْتُونِ` (Preserves initial shaddah on Ba).
   - Surah 97: `بِّسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ إِنَّآ أَنزَلْنَـٰهُ فِى لَيْلَةِ ٱلْقَدْرِ` (Preserves initial shaddah on Ba).

---

### 6. Automated Audit Commands & Invariants Suite

The integrity invariants are continuously verified by automated Vitest suites:
```bash
# Run Quran invariants suite
npx vitest run tests/quran/invariants.test.ts

# Run byte-for-byte integrity check script
npx vite-node scripts/quran/verify-integrity.ts
```
Both verification routines report `0 errors` and `100% fidelity`.
