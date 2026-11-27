# TADABBUR | تَدَبُّر — GitHub Publication Readiness Report

**Assessment Date:** 2026-11-27  
**Repository State:** Cleanly classified (`master` @ `810f8c3`); **NO commit, remote, push, or deployment has been executed**.

---

## 1. Remote & Git Configuration Status
- **Current Branch:** `master` (`HEAD -> master` at `810f8c3`)
- **Configured Remotes (`git remote -v`):** **None configured.**
- **Owner Action Required Before Publishing:** Create the destination GitHub repository and explicitly authorize/configure the remote URL (e.g., `git remote add origin <your-github-repo-url>`). No URL was guessed or configured.

---

## 2. `.gitignore` Protection Review
Targeted additions applied to `.gitignore` without touching any application code or runtime/canonical data:
- Added `*.pdf` to prevent accidental commit of original copyrighted source PDFs anywhere in the workspace.
- Added `__pycache__/` and `*.py[cod]` to ignore binary Python cache files in `scripts/__pycache__/` and `scripts/tafsir/__pycache__/`.
- Added `owner_acceptance_viewport/`, `owner_acceptance_empty_state/`, `AL_MUYASSAR_FULL_DATASET.json`, `AL_MUYASSAR_PILOT_DATASET.json`, `AL_MUYASSAR_DATASET_MANIFEST.json`, and `src/data/tafsir/al-muyassar-production-dataset.json` to protect redundant multi-megabyte intermediate exports and temporary visual captures.
- Verified with `git check-ignore -v` (exit `1` = none ignored) that all critical assets remain un-ignored: `public/data/tafsir/`, `src/data/canonical/`, `src/data/manifests/`, `src/data/tafsir/ibn-kathir-*.json`, `public/fonts/`, `src/assets/fonts/`, `public/favicon.svg`, `public/manifest.webmanifest`, `public/sw.js`, `vite.config.ts`, `package.json`, `package-lock.json`, `tests/`, and `scripts/quran/import-quran.ts`.

---

## 3. Build, Runtime & CI Dependency Audit

### Verified Ready (Fresh Clone Install -> Build -> GitHub Pages Runtime):
- `npm ci` / `npm install`: Complete dependencies defined in `package.json` & `package-lock.json`.
- `npm run build` (`dist/`): Uses strictly `src/`, `public/` (including `public/data/tafsir/` and `public/sw.js`), `index.html`, `tsconfig*.json`, and `vite.config.ts` (`base: './'`, `sourcemap: false`, `pwaPrecacheAssetsPlugin()`).
- Zero hardcoded personal paths, credentials, API keys, or external CDN fonts exist in `src/`, `public/`, `vite.config.ts`, or `index.html`.

### Test Independence & Clean-Clone CI Order (Resolved & Verified):
1. **`tests/tafsir/ibn_kathir_integration.test.ts`:** Replaced the dependency on `.gitignore`-excluded `src/source-material/ibn-kathir/mapped-draft/review-queue.json` with a sanitized, metadata-only tracked test fixture (`tests/fixtures/ibn-kathir-excluded-review-queue.fixture.json`, `38,323` bytes covering all `27` review passages + `305` page flags, stripped of OCR snippets).
2. **`tests/tafsir/dual_tafsir_integration.test.ts`:** Replaced the dependency on `.gitignore`-excluded `src/source-material/al-muyassar/mapped/al-muyassar-full-dataset.json` (`7.87 MB`) with a sanitized tracked test fixture (`tests/fixtures/al-muyassar-excluded-needs-review.fixture.json`, `293,100` bytes containing strictly the `1,759` excluded `needs_review` record coordinates/IDs, zero commentary prose).
3. **`tests/scenarios/acceptance_scenarios.test.ts` & CI Workflow Ordering:** Retained the production `dist/index.html` validation assertion intact with an explicit reminder message (`npm run build` before `npm test`), and updated [GITHUB_PAGES_DEPLOYMENT_GUIDE.md](./GITHUB_PAGES_DEPLOYMENT_GUIDE.md#L69-L80) to execute:
   1. `npm ci`
   2. `npm run typecheck`
   3. `npm run build`
   4. `npm test`
4. **Tracked `scripts/quran/import-quran.ts` Import:** `tests/database/indexeddb.test.ts`, `tests/quran/invariants.test.ts`, and `tests/retrieval/retrieval.test.ts` import types directly from `../../scripts/quran/import-quran`. Because `scripts/quran/` is already tracked, keep `scripts/quran/` included in the repository.

---

## 4. Verification & Dependency Audit
- **Clean-Clone Isolation Check (`npm ci -> npm run typecheck -> npm run build -> npm test`):** Executed in an isolated temporary clean-clone directory containing strictly the `276` staged/modified candidate files + `74` existing unmodified tracked files (`350` files total, **with zero `src/source-material/`, `dist/`, or `node_modules/` prior to install**):
  - `npm ci`: exit `0` (`added 110 packages, and audited 111 packages in 7s`)
  - `npm run typecheck`: exit `0`
  - `npm run build`: exit `0` (`62` modules built in `3.63s`)
  - `npm test`: exit `0` (`Test Files 12 passed (12)`, `Tests 114 passed (114)` in `21.48s`)
- **`npm audit --omit=dev` (Production Dependencies):** Exit `0` — `0` vulnerabilities (`found 0 vulnerabilities` across `5` production dependencies).
- **`npm audit` (Full Tree incl. `devDependencies`):** Exit `1` — `6` dev-only vulnerabilities (`3 moderate`, `1 high`, `2 critical`) across `204` tree packages under `vitest@2.1.9` (`vitest`, `tinypool`, `vite`, `esbuild`, `vite-node`, `@vitest/mocker`). Upgrading requires a breaking major jump to `vitest@5.1.2` (`npm audit fix --force`) — not run per dependency freeze rules.

---

## 5. Exact Owner Approval Checklist Before Staging & Commit
1. Review the updated `276`-file Stage vs Exclude manifest in [GITHUB_REPOSITORY_CONTENT_MANIFEST.md](./GITHUB_REPOSITORY_CONTENT_MANIFEST.md).
2. Optionally sanitize local machine user path strings inside the `4` legacy Phase 3/4 reports (`FINAL_TEST_REPORT.md`, `PHASE3_COMPLETION_REPORT.md`, `PHASE3_TEST_REPORT.md`, `PHASE4_COMPLETION_REPORT.md`) that were already committed in earlier phases.
3. Explicitly authorize staging, committing, remote URL configuration, and `git push` / GitHub Pages activation.
