# LaLaMoz — Ascend Onboarding

A standalone, no-build onboarding experience for **LaLaMoz**, a Persian RTL personal-development platform. It combines a cinematic first impression with a structured, game-like progression journey.

> **Prototype boundary:** this project is intentionally independent. It does not replace or modify the production onboarding, registration, backend, calculations, storage schema, or redirect flow in `MrOsram/LaLaMoz`.

## Experience

- **Cinematic:** atmospheric portal, restrained motion, layered depth, chapter transitions, and a final profile reveal.
- **Gamified:** player identity, five chapters, focus domains, a daily commitment, XP styling, and a first quest.
- **Premium and calm:** charcoal-night surfaces, katana-steel accents, restrained gold, subtle grid/noise, and no distracting game HUD.
- **Persian-first:** `lang="fa"`, `dir="rtl"`, Persian copy and number formatting, with Latin technical labels.
- **Accessible:** keyboard navigation, visible focus, live status feedback, semantic progress state, responsive layouts, and reduced-motion support.
- **Private by design:** draft and sample result are stored locally in the current browser only. No account, API, analytics, or external runtime dependency is used.

## Run locally

Requires Python 3 and Node.js 22 or newer for the automated tests. The website itself has no build tool and no runtime dependencies.

```bash
python3 -m http.server 8000
```

Open <http://localhost:8000>.

## Validate

```bash
node --check app.js
node --test tests/onboarding.test.cjs
python3 scripts/validate_site.py
```

The behavior tests cover the full onboarding journey, required selections, maximum focus domains, goal validation, result persistence, malformed-draft normalization, resume behavior, and cleanup on restart.

## Files

- `index.html` — semantic screens and accessible controls.
- `styles.css` — cinematic visual system, responsive layout, motion and reduced-motion rules.
- `app.js` — step flow, validation, draft resume, summary generation and browser-local persistence.
- `tests/onboarding.test.cjs` — dependency-free behavior tests using Node's built-in test runner.
- `scripts/validate_site.py` — dependency-free static-site validation.
- `.github/workflows/pages.yml` — validation and GitHub Pages deployment.

## Prototype data behavior

An in-progress draft is stored under `lalamoz.ascend.onboarding.v1`. On completion, a sample result is stored under `lalamoz.ascend.onboarding.result`. Both values remain in the current browser's `localStorage`; they are not sent to LaLaMoz or any server. The final action saves a **sample profile only**. It does not log the visitor into, register them with, or redirect them to the production LaLaMoz app.

## GitHub Pages

The repository is configured for a custom GitHub Actions publishing workflow. Pushes to `main` run validation first; only a successful validation job can deploy the static files. The workflow can also be started manually from the Actions tab.

For the first deployment, GitHub Pages must be enabled for this repository with **Settings → Pages → Build and deployment → Source → GitHub Actions**. The first successful workflow creates the `github-pages` deployment environment and publishes the project. The expected project-site URL is:

<https://mrosram.github.io/LaLaMoz-Ascend-Onboarding/>

## Production integration guardrails

Before integrating this experience into the production repository:

1. Treat the current `aop-entry.html` flow and its underlying state as the source of truth. This prototype's fields and labels are illustrative UI, not a replacement questionnaire.
2. Map each existing screen and control to the current data model and calculations. Preserve the existing required/optional rules, validation, step order, calculations, and post-onboarding destination.
3. Preserve the current persistence contracts, including `aop.state.v1` and `aop_onboarding_v1`, as well as resume behavior. Do not write prototype keys into production state.
4. Keep existing API/backend sync behavior intact. Do not move secrets, authentication, or account creation into client-side code.
5. Keep the existing security guard and Content Security Policy. If inline code is introduced into production, regenerate and verify the corresponding CSP hashes; prefer external scripts as this prototype does.
6. Retain the current LaLaMoz wordmark-only brand treatment, Persian RTL behavior, and self-hosted font loading from the production asset tree.
7. Run the existing frontend, security, onboarding, and browser tests before and after the integration. Verify mobile, keyboard-only, reduced-motion, screen-reader announcements, draft resume, and completion redirect.

## License

No license has been assigned. Add one before accepting outside contributions.
