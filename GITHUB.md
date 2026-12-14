# Putting It On GitHub (+ GitHub Pages)

The project is ready to become a public GitHub repository with a GitHub Pages site. This guide
covers the two things that happen outside the repo: creating the repository and switching on Pages.

## What Is Already Prepared

| Path | What it is |
| --- | --- |
| `docs/index.html` | GitHub Pages landing page: features, screenshots, how it works, install steps and download buttons |
| `docs/privacy-policy.html` | Privacy policy page (same file as `store/privacy-policy.html`; refreshed by the build) |
| `docs/downloads/` | Stable download links for the current builds (`justwatch-scenesource-add-to-seerr-chrome.zip` / `-firefox.zip`), refreshed by `python tools/build.py` |
| `docs/assets/` | Icons, screenshots and promo images used by the landing page, mirrored by `node tools/store-assets.mjs` |
| `.github/workflows/ci.yml` | GitHub Actions: builds the extension and runs the unit tests, Firefox lint, Chromium E2E and Firefox smoke test on every push and pull request |
| `.github/ISSUE_TEMPLATE/` | Bug report and new-site request templates |
| `.gitattributes` | Line-ending normalisation and binary markers for images and packages |
| `tools/publish-github.ps1` | One-command publish script: fills in link placeholders, commits and pushes |
| `LICENSE` | MIT (upstream notice retained) |

## Step 1 — Create The Repository

**Option A — with the GitHub CLI:** if `gh` is installed and signed in, the publish script
creates the repository for you. Nothing to do here.

**Option B — on the web:** open <https://github.com/new> and create:

- **Repository name:** `justwatch-scenesource-seerr`
- **Visibility:** Public (public is required for GitHub Pages on free accounts)
- Leave *Add a README*, *Add .gitignore* and *Choose a license* empty — the project already has
  them.

## Step 2 — Publish

Open a new PowerShell window (so the newly installed `git` is on `PATH`), then run:

```powershell
cd C:\Users\scott\OpenUncensored\justwatch-scenesource-seerr
.\tools\publish-github.ps1 -GitHubUser slydogsz
```

What the script does:

1. Replaces the `slydogsz` placeholder in `README.md`, `GITHUB.md`, `docs/index.html`
   and the `store/` docs with your GitHub username, so the source, releases and privacy-policy
   links all point to the right place.
2. Initialises the git repository on branch `main` (if it is not already initialised).
3. Commits everything with the message `JustWatch & SceneSource Add to Seerr v0.3.0`. If no git
   identity is configured yet, it sets a repository-local one: `user.name` = your GitHub
   username and `user.email` = `<username>@users.noreply.github.com` (pass `-Email you@example.com`
   to use a different address).
4. Adds the `origin` remote (`https://github.com/<username>/justwatch-scenesource-seerr.git`) and
   pushes `main`.
5. Prints the Pages setup link.

Notes:

- The first push opens a browser window from Git Credential Manager for GitHub sign-in.
- If the push fails because the repository does not exist yet (Option B skipped), create it at
  <https://github.com/new> and then run `git push -u origin main`.
- Script options: `-Repo other-repo-name`, `-Email you@example.com`, `-SkipPush` (fill links and
  commit only).
- If you use a repo name other than `justwatch-scenesource-seerr`, the URLs in `docs/index.html`
  and this guide keep that name; the username is the only part the script fills in.

## Step 3 — Turn On GitHub Pages

1. Open `https://github.com/slydogsz/justwatch-scenesource-seerr/settings/pages`.
2. Under **Build and deployment** choose **Source: Deploy from a branch**, then
   **Branch: `main`** and folder **`/docs`** → **Save**.
3. After a minute or so the site is live at
   `https://slydogsz.github.io/justwatch-scenesource-seerr/`.
4. Paste the privacy policy URL into the store dashboards:
   `https://slydogsz.github.io/justwatch-scenesource-seerr/privacy-policy.html`

GitHub redeploys the site automatically whenever `docs/` changes on `main`.

## Step 4 — Optional: A GitHub Release For v0.3.0

Repo → **Releases** → **Draft a new release** → tag `v0.3.0`, title `v0.3.0`, attach
`store/upload/justwatch-scenesource-add-to-seerr-0.3.0-chrome.zip` and
`store/upload/justwatch-scenesource-add-to-seerr-0.3.0-firefox.zip` → **Publish release**. The
landing page's "Releases" link points at your releases page, while the download buttons use
`docs/downloads/`, so they always serve the latest build on `main`.

## Continuous Integration

`.github/workflows/ci.yml` runs on every push and pull request: it builds the packages
(`python tools/build.py`), runs the unit tests, `web-ext lint`, the Chromium end-to-end test and
the Firefox smoke test (informational on ubuntu). Check the **Actions** tab after the first push.

## Updating The Site Later

- `python tools/build.py` — rebuilds `dist/`, `store/upload/`, and refreshes `docs/downloads/`
  and `docs/privacy-policy.html` from `store/privacy-policy.html`.
- `node tools/store-assets.mjs` — regenerates `store/screenshots/` and `store/promo/` and mirrors
  them into `docs/assets/`.
- Edit `docs/index.html` to add Chrome Web Store / Firefox Add-ons links once the listings are live.
- Commit and push; GitHub Pages redeploys by itself.
