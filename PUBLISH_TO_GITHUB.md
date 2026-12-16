# GitHub Pages deployment

This repository includes a custom GitHub Actions workflow at `.github/workflows/pages.yml`.

## One-time Pages setup

1. Open the repository on GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Save the setting if GitHub presents a Save button.

## Deploy

Push changes to `main`, or open **Actions → Validate and publish LaLaMoz Ascend → Run workflow** and select `main`.

The workflow runs JavaScript syntax checks, onboarding behavior tests, and static-site validation. It deploys only if all validation steps pass. The artifact contains only `index.html`, `styles.css`, `app.js`, and `.nojekyll`.

Expected site URL: <https://mrosram.github.io/LaLaMoz-Ascend-Onboarding/>
