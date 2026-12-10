# Deployment

The site is static and serves from the repository root. No build step is required.

## Local check

```bash
npm test
npm run serve
# open http://localhost:8080/
```

Smoke-test before publishing:

- Home loads and shows module/tool cards.
- Handbook opens a lesson, quiz works, completion updates the progress pill.
- Calculators change results live; values persist after reload.
- Design check evaluates, saves, loads and deletes a design.
- Planner adds/edits/reorders elements, updates the sketch/profile/issues, saves a draft, exports
  Markdown, and reloads the draft after refresh.
- Mods page shows the version snapshot and verified facts.
- Reference page searches the glossary and export/import/reset work.
- Browser console has no 404s or module errors.

## GitHub Pages

1. Push the repository to GitHub.
2. In **Settings → Pages**, set:
   - Source: **Deploy from a branch**
   - Branch: your default branch
   - Folder: **/ (root)**
3. Wait for the Pages build to finish.

The included `.nojekyll` file is required so GitHub Pages serves the `js/`, `css/` and other
folders without Jekyll processing.

## Paths

All internal links are relative (`handbook.html`, `css/base.css`, `js/pages/home.js`). This makes
the site work under a project Pages path:

```text
https://<user>.github.io/<repo>/
```

Do not add absolute root (`/css/...`) links unless you also set up a custom domain and test it.

## Cache / updates

The site has no service worker. Users get the current files after a normal refresh. If you make a
breaking storage-schema change, bump the storage version in `js/core/storage.js` and add a migration
or a safe fallback; do not silently corrupt existing saved data.

## Release checklist

- [ ] `npm test` passes.
- [ ] No console errors on every page.
- [ ] Version snapshot in `js/data/mods.js` is still correct.
- [ ] Source access dates updated when facts changed.
- [ ] `README.md` and `docs/` match the actual behaviour.
- [ ] `.nojekyll` present.
- [ ] No secrets, no backend dependencies, no absolute local paths.