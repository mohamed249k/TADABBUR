# TADABBUR | تَدَبُّر — GitHub Repository Content Manifest

**Prepared Date:** 2026-11-27  
**Branch / HEAD:** `master` @ `810f8c3` (`feat(phase4): final audit, font independence, performance optimization, and release preparation`)  
**Remote Configured:** None (`git remote -v` empty)  

---

## 1. Current Git Working Tree Snapshot (Post-`.gitignore` Update)

- **Tracked files (`git ls-files`):** `99` files (`74` unmodified, `25` modified)
- **Untracked un-ignored files:** `493` files across `public/` (`230`), `scripts/` (`106`), root `.md` files (`79`), `FINAL_RELEASE_SCREENSHOTS/` (`62`), `src/` (`11`), and `tests/` (`5`)
- **Ignored local workspace items:** `node_modules/`, `dist/` (`246` files, `17.5 MB`), `src/source-material/` (`2,914` files, `218.64 MB`), `temp_ocr/` (`18,996` files, `1,648.22 MB`), `__pycache__/` & `*.py[cod]` (`10` `.pyc` files), `owner_acceptance_viewport/` (`18` PNGs), `owner_acceptance_empty_state/` (`14` PNGs), `AL_MUYASSAR_FULL_DATASET.json` (`7.87 MB`), `AL_MUYASSAR_PILOT_DATASET.json` (`36.9 KB`), `AL_MUYASSAR_DATASET_MANIFEST.json` (`36.2 KB`), `src/data/tafsir/al-muyassar-production-dataset.json` (`3.14 MB`), and `*.pdf`.

---

## 2. Classification of Untracked & Ignored Files (Categories A–H)

### A. Required Application Source Files (11 untracked + 19 modified `src/` files -> INCLUDE)
- **New `src/` modules (`8` files):**
  - `src/domain/tafsirQuality.ts`
  - `src/infrastructure/packages/TafsirPackageManager.ts`
  - `src/presentation/components/AppHeader.tsx`
  - `src/presentation/components/Footer.tsx`
  - `src/presentation/components/MobileBottomNav.tsx`
  - `src/presentation/components/SecondaryMenuDrawer.tsx`
  - `src/presentation/components/TafsirQualityBadge.tsx`
  - `src/presentation/components/TafsirStudyView.tsx`
- **Tafsir verification/quarantine fixtures under `src/data/tafsir/` (`3` untracked files):**
  - `src/data/tafsir/ibn-kathir-corrections.json` (`35,904` bytes) — required by `tests/tafsir/ibn_kathir_integration.test.ts`
  - `src/data/tafsir/ibn-kathir-second-stage-corrections.json` (`1,324,617` bytes) — required by `tests/tafsir/ibn_kathir_integration.test.ts`
  - `src/data/tafsir/ibn-kathir-quarantined-review.json` (`58,856` bytes) — required by `tests/tafsir/ibn_kathir_integration.test.ts`
- **Modified tracked `src/` modules (`19` files):** `src/App.tsx`, `src/core/assistant/ConversationalEngine.ts`, `src/core/retrieval/QuranRetrievalEngine.ts`, `src/core/search/parser.ts`, `src/domain/models.ts`, `src/domain/repositories.ts`, `src/index.css`, `src/infrastructure/database/connection.ts`, `src/infrastructure/repositories/TafsirRepository.ts`, `src/presentation/components/AboutModal.tsx`, `src/presentation/components/ChatView.tsx`, `src/presentation/components/FavoritesView.tsx`, `src/presentation/components/Icons.tsx`, `src/presentation/components/QuranBrowserView.tsx`, `src/presentation/components/QuranVerseCard.tsx`, `src/presentation/components/SettingsView.tsx`, `src/presentation/components/Sidebar.tsx`, `src/presentation/components/TafsirSourcesView.tsx`, `src/pwa/registerServiceWorker.ts` *(plus `.gitignore`, `GITHUB_PAGES_DEPLOYMENT_GUIDE.md`, `index.html`, `public/sw.js`, `tests/scenarios/acceptance_scenarios.test.ts`, and `vite.config.ts` = `25` modified tracked files total)*.

### B. Required Public Quran and Tafsir Datasets (`230` untracked + tracked canonical -> INCLUDE)
- **Tracked canonical Quran datasets (keep untouched):**
  - `src/data/canonical/quran-uthmani.json` (`4,554,518` bytes)
  - `src/data/canonical/quran-search.json` (`1,277,838` bytes)
  - `src/data/manifests/tanzil-manifest.json`
  - `data/raw/tanzil/{download-receipt.json,quran-simple-clean.txt,quran-uthmani.txt}`
- **Untracked runtime Tafsir packages (`230` files, `12.51 MB` — MUST INCLUDE):**
  - `public/data/tafsir/al-muyassar/manifest.json` + `surahs/surah_001.json` .. `surah_114.json` (`115` files)
  - `public/data/tafsir/ibn-kathir/manifest.json` + `surahs/surah_001.json` .. `surah_114.json` (`115` files)

### C. Required Static Assets & Fonts (`1` modified tracked + existing tracked -> INCLUDE)
- `public/sw.js` *(modified — stage)*
- `public/favicon.svg`, `public/manifest.webmanifest`
- `public/fonts/{amiri-bold,amiri-quran-regular,amiri-regular,cairo}.woff2`
- `src/assets/fonts/{amiri-bold,amiri-quran-regular,amiri-regular,cairo}.woff2`

### D. Required Configuration & Package Files (`3` modified tracked + existing tracked -> INCLUDE)
- `package.json`, `package-lock.json`
- `tsconfig.json`, `tsconfig.node.json`
- `vite.config.ts` *(modified — stage)*
- `index.html` *(modified — stage)*
- `.gitignore` *(modified — stage)*

### E. Required Tests & Scripts (`5` untracked test/fixture files + `4` tracked scripts -> INCLUDE; `106` dev/OCR/CDP scripts -> EXCLUDE)
- **Include (`3` untracked Vitest suites + `2` sanitized tracked fixtures + `4` tracked `scripts/quran/*.ts` + `1` modified `tests/scenarios/acceptance_scenarios.test.ts`):**
  - `tests/tafsir/dual_tafsir_integration.test.ts`
  - `tests/tafsir/ibn_kathir_integration.test.ts`
  - `tests/tafsir/quality_transparency.test.ts`
  - `tests/fixtures/al-muyassar-excluded-needs-review.fixture.json` (`293,100` bytes — sanitized `1,759` excluded IDs only)
  - `tests/fixtures/ibn-kathir-excluded-review-queue.fixture.json` (`38,323` bytes — sanitized `332` queue metadata entries only)
  - `scripts/quran/{download.ts,import-quran.ts,validate-source.ts,verify-integrity.ts}` *(required: `tests/` directly imports `scripts/quran/import-quran`)*
- **Exclude from commit (`106` untracked development/OCR/CDP verification scripts):**
  - Root `scripts/*.py` (`35` files: `audit_ibn_kathir_forensic.py`, `audit_ibn_kathir_full.py`, `check_*.py`, `dump_ik_transitions.py`, `extract_muyassar_pilot.py`, `find_*.py`, `generate_pilot_dataset.py`, `inspect_*.py`, `investigate_page_alignment.py`, `parse_pilot_markers.py`, `print_ik_300dpi_transitions.py`, `reconcile_coverage.py`, `render_*.py`, `save_thumbs.py`, `test_*.py`, `validate_pilot_records.py`, `verify_*.py`)
  - `scripts/*.mjs` (`16` files: `audit_and_smoke_suite.mjs`, `capture_owner_acceptance.mjs`, `capture_viewport_package.mjs`, `dual_tafsir_audit_and_screenshots.mjs`, `final_acceptance_proof.mjs`, `final_evidence_and_audit.mjs`, `final_recovery_verification.mjs`, `final_release_candidate_audit.mjs`, `mobile_dom_audit.mjs`, `mobile_responsive_verification.mjs`, `probe_*.mjs`, `redesign_audit_and_screenshots.mjs`, `test_install_live.mjs`, `verify_*.mjs`) — *9 contain hardcoded local `%USERPROFILE%\...` / `.gemini` paths*
  - `scripts/tafsir/*.py` (`55` files: `analyze_needs_review.py`, `audit_*.py`, `build_*.py`, `check_*.py`, `debug_surah5.py`, `detailed_coverage_analysis.py`, `extract_*.py`, `find_*.py`, `full_book_mapper.py`, `generate_al_muyassar_production_packages.py`, `inspect_*.py`, `manual_audit_samples.py`, `pilot_mapping.py`, `prepare_*.py`, `print_lines.py`, `reextract_*.py`, `scan_all_markers.py`, `score_remaining_corpus_risk.py`, `surahs_data.py`, `test_*.py`) — *not imported at runtime or in tests; `build_ibn_kathir_stage2_layer.py` contains a local hardcoded workspace root path*

### F. Documentation, Audit Reports & Release Candidate Files (`79` untracked root `.md` files -> SELECTIVE)
- **Recommended to INCLUDE (`5` clean public release docs with zero personal paths):**
  - `FINAL_RELEASE_AUDIT.md`, `RELEASE_CHECKLIST.md`, `RELEASE_NOTES.md`, `GITHUB_REPOSITORY_CONTENT_MANIFEST.md`, `GITHUB_PUBLICATION_READINESS.md` *(see note regarding build-before-test ordering in [GITHUB_PAGES_DEPLOYMENT_GUIDE.md](./GITHUB_PAGES_DEPLOYMENT_GUIDE.md#L72-L79))*
- **Recommended to EXCLUDE from clean public commit (`74` historical working/phase audit reports):**
  - `AL_MUYASSAR_*.md` (`20` files), `IBN_KATHIR_*.md` (`24` files), `DUAL_TAFSIR_*.md` (`7` files), `MOBILE_*.md` (`4` files), `INLINE_TAFSIR_*.md` (`3` files), `FINAL_ACCEPTANCE_EVIDENCE_REPORT.md`, `FINAL_FUNCTIONAL_ACCEPTANCE_REPORT.md`, `FINAL_MOBILE_ACCEPTANCE_REPORT.md`, `FINAL_PRODUCT_REDESIGN_REPORT.md`, `FINAL_REGRESSION_TEST_REPORT.md`, `FINAL_RELEASE_READINESS_REPORT.md`, `FINAL_UI_UX_AUDIT.md`, `NEW_DESIGN_SYSTEM.md`, `NEW_INFORMATION_ARCHITECTURE.md`, `OWNER_VIEWPORT_ACCEPTANCE_CATALOG.md`, `OWNER_VISUAL_ACCEPTANCE_PACKAGE.md`, `RESPONSIVE_CROSS_DEVICE_AUDIT.md`, `RESPONSIVE_FINAL_AUDIT.md`, `SETTINGS_AND_DARK_MODE_AUDIT.md`, `SOURCE_MANAGEMENT_UX_AUDIT.md`, `TAFSIR_INSTALLATION_AND_RETRIEVAL_FIX.md`, `TAFSIR_QUALITY_TRANSPARENCY_REPORT.md` — *30 of these contain local `%USERPROFILE%\...` or `.gemini` artifact paths*.

### G. OCR Intermediates, PDFs, Temporary Files & Screenshots (EXCLUDE)
- **Ignored in `.gitignore` (`~1.9 GB` kept locally, safe from Git):**
  - `src/source-material/` (`2,914` files, `218.64 MB` — includes `al-muyassar-original.pdf`, `ibn-kathir.pdf.pdf`, `2,675` OCR JSONs, logs, mapped drafts)
  - `temp_ocr/` (`18,996` files, `1,648.22 MB` — OCR PNGs, Chrome profiles, audit JSON)
  - `*.pdf`, `dist/` (`246` files, `17.5 MB`), `node_modules/`
  - `__pycache__/`, `*.py[cod]` (`10` `.pyc` files under `scripts/`)
  - `owner_acceptance_viewport/` (`18` PNGs, `1.23 MB`), `owner_acceptance_empty_state/` (`14` PNGs, `0.84 MB`)
  - `AL_MUYASSAR_FULL_DATASET.json` (`7.87 MB`), `AL_MUYASSAR_PILOT_DATASET.json`, `AL_MUYASSAR_DATASET_MANIFEST.json`, `src/data/tafsir/al-muyassar-production-dataset.json` (`3.14 MB`)
- **Un-ignored local review artifact (DO NOT STAGE into app repo unless intentionally desired):**
  - `FINAL_RELEASE_SCREENSHOTS/` (`62` PNG files, `5.15 MB` across `compact-mobile/`, `mobile/`, `tablet/`, `desktop/`, `light/`, `dark/`)

### H. Sensitive / Private Materials Audit
- **Secrets / Tokens / `.env*` / Keys:** `0` `.env*`, `.pem`, `.key` files exist in workspace; `0` secrets or tokens found in `src/`, `public/`, `tests/`, or tracked files (`tests/security/sanitization.test.ts` passes).
- **Local Machine User Paths:**
  - `0` matches across `src/`, `public/`, `tests/`, `scripts/quran/`, `vite.config.ts`, `index.html`, and `.gitignore` (apart from regex pattern comments in `tests/security/sanitization.test.ts`).
  - Matches exist ONLY in untracked internal audit `.mjs` scripts (`9`), untracked `scripts/tafsir/build_ibn_kathir_stage2_layer.py` (`1`), untracked historical root `.md` reports (`30`), plus `4` legacy Phase 3/4 reports already committed earlier (`FINAL_TEST_REPORT.md`, `PHASE3_COMPLETION_REPORT.md`, `PHASE3_TEST_REPORT.md`, `PHASE4_COMPLETION_REPORT.md`).

---

## 3. Proposed Git Staging Plan (Exact Include vs Exclude)

### Stage (Include — `276` files total modified/added):
1. All `25` modified tracked files (`git add -u` or explicit paths):
   `.gitignore`, `GITHUB_PAGES_DEPLOYMENT_GUIDE.md`, `index.html`, `public/sw.js`, `vite.config.ts`, `src/App.tsx`, `src/core/assistant/ConversationalEngine.ts`, `src/core/retrieval/QuranRetrievalEngine.ts`, `src/core/search/parser.ts`, `src/domain/models.ts`, `src/domain/repositories.ts`, `src/index.css`, `src/infrastructure/database/connection.ts`, `src/infrastructure/repositories/TafsirRepository.ts`, `src/presentation/components/{AboutModal,ChatView,FavoritesView,Icons,QuranBrowserView,QuranVerseCard,SettingsView,Sidebar,TafsirSourcesView}.tsx`, `src/pwa/registerServiceWorker.ts`, `tests/scenarios/acceptance_scenarios.test.ts`
2. Untracked required application modules (`8` files):
   `src/domain/tafsirQuality.ts`, `src/infrastructure/packages/TafsirPackageManager.ts`, `src/presentation/components/{AppHeader,Footer,MobileBottomNav,SecondaryMenuDrawer,TafsirQualityBadge,TafsirStudyView}.tsx`
3. Untracked Tafsir audit fixtures (`3` files):
   `src/data/tafsir/ibn-kathir-corrections.json`, `src/data/tafsir/ibn-kathir-quarantined-review.json`, `src/data/tafsir/ibn-kathir-second-stage-corrections.json`
4. Untracked runtime Tafsir datasets (`230` files):
   `public/data/tafsir/` (`al-muyassar/` + `ibn-kathir/`)
5. Untracked test suites & sanitized clean-clone fixtures (`5` files):
   `tests/tafsir/dual_tafsir_integration.test.ts`, `tests/tafsir/ibn_kathir_integration.test.ts`, `tests/tafsir/quality_transparency.test.ts`, `tests/fixtures/al-muyassar-excluded-needs-review.fixture.json`, `tests/fixtures/ibn-kathir-excluded-review-queue.fixture.json`
6. Release & repository documentation (`5` files):
   `FINAL_RELEASE_AUDIT.md`, `RELEASE_CHECKLIST.md`, `RELEASE_NOTES.md`, `GITHUB_REPOSITORY_CONTENT_MANIFEST.md`, `GITHUB_PUBLICATION_READINESS.md`

### Keep Excluded (Do NOT Stage):
- Ignored by `.gitignore` (`node_modules/`, `dist/`, `src/source-material/`, `temp_ocr/`, `*.pdf`, `__pycache__/`, `*.py[cod]`, `owner_acceptance_*`, `AL_MUYASSAR_*.json`, `src/data/tafsir/al-muyassar-production-dataset.json`)
- Untracked dev/OCR/verification scripts (`106` files in `scripts/*.py`, `scripts/*.mjs`, `scripts/tafsir/*.py`)
- Untracked historical working reports (`74` files at root)
- Visual acceptance evidence folder (`FINAL_RELEASE_SCREENSHOTS/`, `62` files / `5.15 MB`)
