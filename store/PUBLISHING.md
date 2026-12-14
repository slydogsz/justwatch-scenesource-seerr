# Publishing Guide — JustWatch & SceneSource Add to Seerr

Short version: Chrome extensions live on the **Chrome Web Store** (Google Play is for Android
apps). Firefox add-ons live on **addons.mozilla.org (AMO)**. The Edge Add-ons store accepts the
same package as Chrome, if you want a third listing later.

Everything you paste into the dashboards is in `store/chrome/listing.md` and
`store/firefox/listing.md`; the images are in `store/screenshots/` and `store/promo/`; the upload
packages are in `store/upload/` (copies of the `dist/` packages, refreshed by
`python tools/build.py`).

## Accounts And Costs

| Store | Account | Cost | Dashboard |
| --- | --- | --- | --- |
| Chrome Web Store | Google account | $5 one-time developer registration fee | <https://chrome.google.com/webstore/devconsole> |
| Firefox Add-ons (AMO) | Mozilla Account | Free | <https://addons.mozilla.org/developers/> |
| Microsoft Edge Add-ons (optional) | Microsoft account | Free | <https://partner.microsoft.com/dashboard/microsoftedge/> |

Things only you can supply:

- **A public URL for the privacy policy** — upload `store/privacy-policy.html` somewhere public
  (see [Hosting the Privacy Policy](#hosting-the-privacy-policy)) and paste its URL into both
  dashboards. Chrome does not strictly require one when no data is collected; AMO asks for one
  if any data is transmitted, and linking it is good practice either way.
- **Support email** — `support@ellercomp.com` is used as a placeholder in
  `store/privacy-policy.html`, `store/PRIVACY.md` and the listing docs. Change it if you prefer
  another address (edit the files, then host the updated policy).
- **A GitHub account (recommended):** the repository ships a ready-made GitHub Pages site
  (`docs/`), a CI workflow and `tools/publish-github.ps1`. One run publishes everything to
  `https://github.com/slydogsz/justwatch-scenesource-seerr` and gives you the privacy
  policy URL, the AMO homepage/support URL and a public download page. See `GITHUB.md`.

## What's In `store/`

| Path | Size | Used for |
| --- | --- | --- |
| `store/upload/justwatch-scenesource-add-to-seerr-0.3.0-chrome.zip` | — | Chrome Web Store upload (+ Edge) |
| `store/upload/justwatch-scenesource-add-to-seerr-0.3.0-firefox.zip` | — | Firefox Add-ons upload (same bytes as the `.xpi`) |
| `store/chrome/listing.md` | — | Every field for the Chrome Web Store dashboard |
| `store/firefox/listing.md` | — | Every field for the Firefox Add-ons dashboard |
| `store/screenshots/01-scenesource-posts.png` | 1280×800 | Screenshot 1 (both stores) |
| `store/screenshots/02-justwatch-button.png` | 1280×800 | Screenshot 2 (both stores) |
| `store/screenshots/03-settings.png` | 1280×800 | Screenshot 3 (both stores) |
| `store/screenshots/04-popup.png` | 1280×800 | Screenshot 4 (both stores) |
| `store/promo/small-tile-440x280.png` | 440×280 | Chrome small promo tile |
| `store/promo/marquee-1400x560.png` | 1400×560 | Chrome marquee tile (optional) |
| `store/privacy-policy.html` | — | Host this; paste the URL in both stores |
| `store/PRIVACY.md` | — | Same policy in Markdown for a repository |
| `store/PUBLISHING.md` | — | This guide |
| `icons/icon-128.png` | 128×128 | Store icon (already inside both packages) |

## Pre-Flight Check

Run these from `justwatch-scenesource-seerr/` before uploading:

```powershell
python tools/build.py            # dist/chrome, dist/firefox, zips, store/upload copies
node --test tests/               # 19 unit tests
node tests/e2e-chrome.mjs        # Chromium end-to-end test
npx web-ext lint --source-dir dist/firefox
node tests/e2e-firefox.mjs       # Firefox headless smoke test

# Optional: regenerate the store images (needs Edge/Chrome and internet for the JustWatch shot)
node tools/store-assets.mjs
```

- The Chrome zip has `manifest.json` at the root with no `browser_specific_settings`; the Firefox
  zip has `manifest.json` at the root and keeps `browser_specific_settings.gecko`.
- **Versioning:** `manifest.json` currently says `0.3.0`. Every store upload needs a version
  higher than the last one accepted for that listing. To release an update, bump `version`,
  run `python tools/build.py` (package names follow automatically), re-run the tests and upload.
- `dist/chrome` and `dist/firefox` are the unpacked folders if you want to load the exact store
  build locally first.

## Chrome Web Store — Step By Step

1. Go to <https://chrome.google.com/webstore/devconsole>, sign in with your Google account and pay
   the one-time $5 developer registration fee if you have not already. Set the publisher name
   when prompted.
2. Click **Add new item** and upload
   `store/upload/justwatch-scenesource-add-to-seerr-0.3.0-chrome.zip`.
3. **Store listing** tab — copy the values from `store/chrome/listing.md`:
   - name and short description are taken from the manifest automatically;
   - paste the detailed description; choose category **Entertainment**, language **English (US)**;
   - upload the four screenshots from `store/screenshots/` in order;
   - upload `store/promo/small-tile-440x280.png` as the small promo tile (and the marquee tile if you want).
4. **Privacy** tab — copy the single-purpose text and the permission justifications from
   `store/chrome/listing.md`; answer **No** to remote code; leave every data-collection checkbox
   unticked; paste your privacy policy URL; tick the certification boxes.
5. **Distribution** tab — visibility **Public**, pricing **Free**, all regions.
6. **Test instructions** tab — optional; a suggested note is in `store/chrome/listing.md`.
7. Click **Submit for review**. Reviews usually take from a few hours to a few days; brand-new
   developer accounts can take up to about a week. After approval the item is published
   automatically unless you unticked that option (a deferred publish expires after 30 days).

## Firefox Add-ons (AMO) — Step By Step

1. Sign in at <https://addons.mozilla.org/developers/> with a Mozilla Account (free) and click
   **Submit a New Add-on** → **On this site** (listed on AMO).
2. Upload `store/upload/justwatch-scenesource-add-to-seerr-0.3.0-firefox.zip`. The validator
   should report no errors, warnings or notices.
3. Compatible platforms: tick **Firefox** and **Firefox for Android** (the manifest declares
   `gecko_android`; untick Android if you prefer desktop only).
4. Source code submission: choose **No** — the package is unminified source and the build only
   copies files.
5. **Describe add-on** — copy the values from `store/firefox/listing.md` (name, suggested
   `justwatch-scenesource-add-to-seerr` URL slug, summary, Markdown description, categories
   **Search Tools** + **Photos, Music & Videos**, support email, license **MIT**, privacy policy
   URL, notes for reviewers, release notes).
6. Click **Submit Version**. Validation and signing are automatic; a new add-on is then reviewed
   by a Mozilla reviewer (usually a day or two) before it appears on the listing.

## Optional: Microsoft Edge Add-ons

The Chrome package works unchanged in Edge. Register at
<https://partner.microsoft.com/dashboard/microsoftedge/> (free), create a new extension, upload
`store/upload/justwatch-scenesource-add-to-seerr-0.3.0-chrome.zip`, and reuse the Chrome listing
text, privacy answers and images.

## Hosting The Privacy Policy

`store/privacy-policy.html` is one self-contained file (inline CSS, no external requests). Any
static host works:

- **GitHub Pages (prepared)** — publish the repository with `tools/publish-github.ps1` (see
  `GITHUB.md`), then in **Settings → Pages** choose **Deploy from a branch**, branch `main`,
  folder `/docs`. The privacy policy is then at
  `https://slydogsz.github.io/justwatch-scenesource-seerr/privacy-policy.html`.
  `python tools/build.py` refreshes `docs/privacy-policy.html` from `store/privacy-policy.html`,
  so edit the file in `store/` and rebuild.
- **Cloudflare Pages / Netlify / Vercel** — drag the file in as a single-file site.
- **Your own web server** — upload it next to your other pages.

Paste the resulting URL into the Chrome **Privacy** tab and the AMO **privacy policy** field.
If you change the contact email, edit `store/privacy-policy.html` before hosting it.

## Publishing Updates

1. Make the change and bump `version` in `manifest.json`.
2. `python tools/build.py`, then run the tests.
3. **Chrome:** Developer Dashboard → your item → **Package** → **Upload new package** → add the
   "What's new" text on the Store listing tab → **Submit for review**.
4. **Firefox:** the add-on's page on AMO → **Upload New Version** → upload the new `-firefox.zip`
   from `store/upload/` → add release notes → **Submit Version**. Always upload from the existing
   add-on page so AMO treats it as an update.
5. If the UI changed, regenerate the screenshots with `node tools/store-assets.mjs` and replace
   them in both listings.
6. If the project is on GitHub, commit and push (`git add -A`, `git commit -m "Release vX.Y.Z"`,
   `git push`). `python tools/build.py` has already refreshed `docs/downloads/`, so the GitHub
   Pages site serves the new packages as soon as Pages redeploys. Optionally tag the release and
   attach the two zips from `store/upload/` (see `GITHUB.md`).

## Review Readiness Notes

- **Permissions:** only `storage` plus host access to `justwatch.com` and `scnsrc.me`; the
  justifications in `store/chrome/listing.md` match the manifest.
- **Consistent data statements:** Chrome's privacy tab says no data is collected; the Firefox
  manifest declares `data_collection_permissions.required: ["none"]`; the privacy policy says
  the same. Keep all three in step if anything changes.
- **No remote code, no analytics, no external requests** — content scripts only add buttons and
  open the user's Seerr search page in a new tab.
- **Trademarks:** the name uses JustWatch and SceneSource descriptively, and the descriptions and
  privacy page include the non-affiliation disclaimer. The original JustWatch Add to Seerr
  extension is itself live on both stores with a similar name.
- **Default URL:** both listings state that the Seerr URL is pre-filled with
  `https://shows.ellercomp.com/` and can be changed.
- **Screenshots** show the current 0.3.0 UI and match the published package.

## After Publishing

- Optionally add the store links to the top of `README.md` so users can install with one click.
- Keep the published package and `manifest.json` version in sync; the source tree, `store/`
  assets and docs here are the complete source of what was submitted.
