# PWM – Personal Wealth Management

A private, installable PWA for tracking assets, investments, pensions, loans and planning. Data is stored locally in the browser on each device.

## Run locally (no Vercel required)

Requirements: Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. To create the static site locally:

```bash
npm run build
```

The static website is written to `out/`.

## Deploy to GitHub Pages

1. Use the repository `hussainadnan/pwm`. Extract this ZIP and upload the **contents of the `wealth-app` folder** to the repository root (do not upload the outer `wealth-app` folder as a nested directory). You can use GitHub in your browser: **Add file → Upload files**, then drag the extracted project files/folders into the upload area and commit them to `main`.
2. In GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` builds and deploys the app. The site URL will be `https://hussainadnan.github.io/pwm/`.
4. After the workflow completes, open that URL in Safari on your iPhone, tap **Share → Add to Home Screen**.

If you use a different repository name, update `repo` in `next.config.mjs` and `NEXT_PUBLIC_BASE_PATH` in `.github/workflows/deploy.yml` to match it.

## Move your existing Vercel data

Before switching domains, open the current app and go to **Data & settings → Backup & restore → Export backup**. After opening the GitHub Pages version, use **Import backup** to restore your assets, loans, pension settings and history. Browser data does not automatically transfer between the Vercel and GitHub Pages domains. Re-enable the passcode and Face ID on the new site; passcode credentials are deliberately not imported with backups.

## iPhone installation

Open the GitHub Pages URL in Safari (not an in-app browser), tap Share, then **Add to Home Screen**. Launch PWM from its Home Screen icon. The service worker caches the site shell for repeat/offline launches.

## Important deployment limitations

GitHub Pages is static hosting and does not run Next.js API routes or server functions. The stock search/quote endpoints from the Vercel version have therefore been removed from this Pages build. Existing stock positions can still be edited manually, and the Samsung PSU share price is editable in the PSU screen. Live market quotes would require a separate quote provider with a browser-safe API, or a small backend/serverless function.

The app's data (including the passcode hash) is stored in browser local storage and does not sync between devices. Export a backup regularly. A passcode lock is a privacy barrier, not encryption of the underlying browser storage; biometric unlock depends on iOS/Safari WebAuthn support and the installed site's HTTPS origin.
