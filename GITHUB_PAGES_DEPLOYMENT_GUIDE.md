# تَدَبُّر | TADABBUR
## GitHub Pages Production Deployment & Operations Guide
### Phase 4 Deliverable

**Project**: تَدَبُّر | TADABBUR — Verified Conversational Quranic Assistant  
**Date**: November 2026  
**Auditor**: Lead Release Engineer  
**Status**: APPROVED DEPLOYMENT SPECIFICATION  

---

> [!IMPORTANT]
> **Owner Authorization Prerequisite**: Do not publish, push changes to a public repository, or trigger deployment pipelines without explicit authorization from the project owner.

---

### 1. Architectural Readiness for Static Hosting

Tadabbur is architected as a pure client-side application with zero backend or server-side dependencies. It is completely ready for static hosting on **GitHub Pages** under any repository name or subpath (e.g. `https://<username>.github.io/<repository-name>/`).

#### Pre-Configured Settings:
- **Relative Base**: Configured in `vite.config.ts` via `base: './'`.
- **Relative Manifest**: Configured with `start_url: "./"` and `scope: "./"`.
- **Self-Hosted Assets**: All JavaScript, CSS, SVGs, and WOFF2 fonts are bundled in `dist/assets/` using relative links.
- **Output Directory**: `dist/`.

---

### 2. Deployment Method A: GitHub Actions Workflow (Recommended)

This method automates testing, building, and deployment whenever a release tag is pushed.

#### Step 1: Create Workflow File
Create `.github/workflows/deploy.yml` with the following configuration:

```yaml
name: Deploy Tadabbur to GitHub Pages

on:
  push:
    branches: [ master ]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build-and-deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'

      - name: Install Dependencies
        run: npm ci

      - name: Strict Typecheck
        run: npm run typecheck

      - name: Build Production Bundle
        run: npm run build

      - name: Run Test Suite (requires dist/index.html built above)
        run: npm test

      - name: Setup Pages
        uses: actions/configure-pages@v4

      - name: Upload Pages Artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: './dist'

      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

#### Step 2: Configure Repository Settings in GitHub
1. Open your repository on GitHub.
2. Navigate to **Settings** ➡️ **Pages**.
3. Under **Build and deployment**:
   - Source: Select **GitHub Actions**.
4. Trigger the workflow by pushing to `master` (or manually running it under the **Actions** tab).

---

### 3. Deployment Method B: Manual Branch Deployment

If deploying via a dedicated `gh-pages` branch without Actions:

```powershell
# 1. Clean production build
npm run build

# 2. Deploy dist/ directory using npx gh-pages
npx gh-pages -d dist
```

In GitHub Repository Settings ➡️ Pages:
- Source: Select **Deploy from a branch**.
- Branch: Select `gh-pages` / `/ (root)`.
- Save.

---

### 4. Post-Deployment Verification Checklist

Once the deployment completes and GitHub assigns the live URL (e.g. `https://<user>.github.io/TADABBUR/`):

1. **Subpath Asset Loading**: Open the browser Developer Tools Network tab; verify that all scripts, styles, and font files load with HTTP status `200` without `404` errors.
2. **Initial Seeding**: Verify that the application prompts or completes initial local IndexedDB seeding of the 6,236 Ayahs.
3. **PWA Installation**: In Chrome / Edge / Safari, verify that the "Install Tadabbur" or "Add to Home Screen" icon appears in the address bar.
4. **Offline Mode**:
   - In DevTools ➡️ Network tab, select **Offline**.
   - Reload the page. Verify the application shell loads from Cache Storage.
   - Query a verse (e.g. `البقرة 255`). Verify instant local retrieval from IndexedDB.

---

### 5. Troubleshooting Common GitHub Pages & PWA Issues

| Problem | Cause | Solution |
| :--- | :--- | :--- |
| **Blank White Screen** | Asset paths start with `/assets` instead of `./assets` | Verified: `vite.config.ts` uses `base: './'`. Do not change to absolute `/`. |
| **PWA Install Prompt Missing** | Service worker not registered or non-HTTPS | GitHub Pages enforces HTTPS automatically. Ensure the site is accessed via `https://`. |
| **Font Rendering Delay** | Google Fonts blocked or slow network | Fixed: Fonts are 100% self-hosted locally in `dist/assets/`. |
| **Cache Not Updating After Deploy** | Browser serving stale Service Worker cache | The service worker uses `tadabbur-cache-v2`. Incrementing the cache key triggers cache eviction on next visit. |
