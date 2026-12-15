# JustWatch & SceneSource Add to Seerr

A Chrome and Firefox extension (Manifest V3) that opens a movie or TV show in your
Seerr instance. It is a fork of the MIT-licensed
[JustWatch Add to Seerr](https://chromewebstore.google.com/detail/justwatch-add-to-seerr/maelfdbkccijeongefbhbeimcnekgmbc)
v0.1.0 ([Firefox listing](https://addons.mozilla.org/en-CA/firefox/addon/justwatch-add-to-seerr/))
with SceneSource support added alongside JustWatch.

[Source on GitHub](https://github.com/slydogsz/justwatch-scenesource-seerr) ·
[GitHub Pages site & downloads](https://slydogsz.github.io/justwatch-scenesource-seerr/) ·
[Publishing guide](GITHUB.md)

## Features

- **JustWatch** – keeps the original floating **Open in Seerr** button on movie and TV title pages.
- **SceneSource (scnsrc.me)** – adds an **Open in Seerr** button next to every post title on the
  homepage, category, archive and search pages (and on single-post pages).
- **Clean search queries** – SceneSource release tags are stripped before searching Seerr, so a
  post titled `The Gilded Age S04E01 Ring the Bells 1080p AMZN WEB-DL DDP5.1 Atmos H.264-FLUX`
  opens a Seerr search for `The Gilded Age`, and `Resident Evil 2026 AMZN WEB H264-MUSiCANA`
  opens a search for `Resident Evil 2026`.
- **Pluggable sites** – every site is one small adapter file in `src/sites/`. The engine, popup,
  settings page and build pick it up from there (see [Adding Another Site](#adding-another-site)).
- **No API key or account setup** – clicking a button opens Seerr's own search page
  (`/search?query=...`) in a new tab. You stay in control and submit the request inside Seerr.
- **Your own server** – enter a URL, host name or IP address with an optional port. Nothing is
  pre-filled.
- **Optional sign-in** – sign in with a Seerr or Jellyfin/Emby account from the settings page. The
  password is not saved. Plex users sign in on the Seerr page.
- **Toolbar popup** – shows the current JustWatch title, or the current SceneSource post when a
  single post is open. On SceneSource listing pages with many posts it points you to the buttons.
- **Independent toggles** – one show/hide toggle per site in the extension settings.

## Title Cleanup Examples

| SceneSource post title | Seerr search query |
| --- | --- |
| `The Gilded Age S04E01 Ring the Bells 1080p AMZN WEB-DL DDP5.1 Atmos H.264-FLUX` | `The Gilded Age` |
| `Maigret 2025 S02E03 Maigrets Revolver Part 1 1080p AMZN WEB-DL DDP5.1 H.264-playWEB` | `Maigret 2025` |
| `Squid Game The Challenge S02 Part 1 1080p WEB h264-EDITH` | `Squid Game The Challenge` |
| `The Witcher S04 1080p NF WEB-DL DDP5.1 Atmos H.264-FLUX` | `The Witcher` |
| `Resident Evil 2026 AMZN WEB H264-MUSiCANA` | `Resident Evil 2026` |
| `Downton Abbey The Grand Finale 2025 1080p BluRay H264-RiSEHD` | `Downton Abbey The Grand Finale 2025` |

Recognised TV formats include `S04E01`, `S04` (season packs), `S01E01E02`, `1x02`, and
`Season 4`. Dot-separated scene names are supported too. Movie and TV category links on each post
are used as a tie-breaker when a title has no season/episode marker.

## Install

### Chrome / Edge (unpacked)

1. Build (or use the prebuilt folder): `python tools/build.py` creates `dist/chrome`.
2. Open `chrome://extensions` (Edge: `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and select `justwatch-scenesource-seerr/dist/chrome`.
4. If the original JustWatch Add to Seerr extension is still enabled, disable or uninstall it so
   JustWatch pages do not show two floating buttons.

The zip in `dist/justwatch-scenesource-add-to-seerr-0.3.0-chrome.zip` is ready for the Chrome Web
Store developer dashboard (or for sharing/packing yourself). Loading it locally as an unpacked
extension is the quickest option.

### Firefox

Temporary install (works in standard release Firefox; lasts until Firefox restarts):

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and choose `dist/firefox/manifest.json`.

Permanent install:

- Upload `dist/justwatch-scenesource-add-to-seerr-0.3.0-firefox.zip` (or the `.xpi`) as an
  unlisted add-on at <https://addons.mozilla.org/developers/> (free signing), then install the
  signed file; **or**
- On Firefox Developer Edition, Nightly or ESR, set `xpinstall.signatures.required` to `false`
  in `about:config`, then install the `.xpi` from `about:addons` → gear menu → **Install Add-on
  From File…**.

Disable or uninstall the original JustWatch Add to Seerr first. Firefox lint passes with no
errors, warnings or notices.

### Publishing To The Stores

Chrome/Edge and Firefox store packages, listing copy, screenshots, promo tiles, a privacy policy
and a step-by-step submission guide are ready in `store/`:

- `store/PUBLISHING.md` – accounts and fees, the Chrome Web Store and Firefox Add-ons (AMO)
  walkthrough, hosting the privacy policy, and publishing updates.
- `store/chrome/listing.md`, `store/firefox/listing.md` – every listing field, category,
  permission justification and reviewer note to paste into each dashboard.
- `store/screenshots/` – four 1280×800 screenshots; `store/promo/` – 440×280 and 1400×560 tiles.
- `store/privacy-policy.html` – a self-contained privacy policy page to host and link.
- `store/upload/` – the exact zip files to upload (refreshed by `python tools/build.py`).
- `node tools/store-assets.mjs` regenerates the screenshots and promo tiles from the built
  extension.

### GitHub & GitHub Pages

Everything needed to publish the project is included:

- `docs/` – a GitHub Pages site (landing page, download buttons for both builds, screenshots and
  the privacy policy).
- `tools/publish-github.ps1` – fills in your GitHub username in all links, initialises the
  repository, commits and pushes in one command.
- `.github/workflows/ci.yml` – GitHub Actions CI (build, unit tests, Firefox lint, Chromium E2E,
  Firefox smoke test).
- `.github/ISSUE_TEMPLATE/` – bug report and new-site request templates.
- `GITHUB.md` – the full walkthrough.

```powershell
.\tools\publish-github.ps1 -GitHubUser slydogsz
```

Then open the repository's **Settings → Pages**, choose **Deploy from a branch**, branch `main`,
folder `/docs` and save. The site is then at
`https://slydogsz.github.io/justwatch-scenesource-seerr/`, and the privacy policy URL
for the store dashboards is
`https://slydogsz.github.io/justwatch-scenesource-seerr/privacy-policy.html`.

## Usage

- **SceneSource** – browse <https://www.scnsrc.me/> or any category/search/archive page and click
  **Open in Seerr** next to the post title. A new tab opens
  `https://shows.ellercomp.com/search?query=<cleaned title>`; pick the matching movie/show and
  request it (and choose seasons for TV) as usual.
- **JustWatch** – on a movie or TV title page, click the floating **Open in Seerr** button in the
  bottom-right corner, or use the toolbar popup's **Open in Seerr** button.
- **Toolbar popup** – when a SceneSource single-post page is open, the popup shows that post's
  cleaned title and can open Seerr too. On a listing page with multiple posts, use the per-post
  buttons.
- **Changing the Seerr URL** – edit it in the toolbar popup, the extension settings page, or the
  dialog that appears if the URL has been cleared. There is no default. For plain HTTP on a public host name, type `http://` yourself. Addresses without a scheme are normalised automatically (`shows.ellercomp.com`
  becomes `https://shows.ellercomp.com/`, LAN/IP/local addresses default to `http://`).

## Notes

- The extension opens Seerr's search UI and does not call the Seerr API or request titles
  automatically. This matches the original JustWatch extension's no-API-key design and means
  requests are made by your own logged-in Seerr session.
- Talk-show episodes posted without an `SxxExx` marker (for example
  `Seth Meyers 2025 08 14 Pierce Brosnan 1080p WEB h264-JOAN`) keep the date/guest in the query;
  TMDB search normally still finds the show, and you can edit the query in Seerr's search box.
- Cleanup is heuristic. If an unusual title is shortened incorrectly, edit the query in Seerr's
  search box before requesting.

## Adding Another Site

Every site is a small definition in `src/sites/`. The engine (`src/engine.js`), the registry
(`src/registry.js`), the popup, the settings page and the build are generic: they read the site
definitions, so adding a site takes just two edits:

1. Create `src/sites/<id>.js` with the site definition.
2. Add its URL patterns and a content-script entry to `manifest.json`.

Then run `python tools/build.py`. Nothing in the engine, popup or options page needs to change.

### Sites that list posts (the usual case)

Release blogs and news sites are handled by `AddToSeerr.definePostSite()`. A typical definition
only needs metadata and a `parseTitle` function:

```js
(function () {
  "use strict";

  const core = globalThis.JustWatchAddToSeerrCore;
  const registry = globalThis.AddToSeerr;
  if (!core || !registry) return;

  const site = registry.definePostSite({
    id: "example",
    label: "Example Site",
    hostnames: ["example.com"],                 // matches example.com and any subdomain
    settingKey: "showExampleButtons",           // storage key for the on/off toggle
    defaultEnabled: true,
    options: {                                  // settings page copy + element IDs
      controlId: "show-example-buttons",
      statusId: "example-status",
      label: "Show Open in Seerr buttons next to Example Site posts",
      description: "Adds an Open in Seerr button beside every post on example.com.",
      savedMessage: "Example Site button setting saved.",
    },
    popup: {                                    // toolbar popup copy
      titleLabel: "Current Example Site post",
      pageHint: "Open an Example Site post to use this popup.",
      listHint: "Use the Open in Seerr button next to a post on this page.",
    },
    parseTitle(rawTitle, post) {                // raw post title -> Seerr search query
      return core.parseSceneSourceTitle(rawTitle).query;
    },
  });

  if (typeof module !== "undefined" && module.exports) module.exports = site;
})();
```

Then, in `manifest.json`, add the site's patterns to `host_permissions` and a content-script
entry that loads `src/core.js`, `src/registry.js`, the site file and `src/engine.js`:

```json
{
  "matches": ["*://*.example.com/*"],
  "js": ["src/core.js", "src/registry.js", "src/sites/example.js", "src/engine.js"],
  "run_at": "document_idle"
}
```

The popup and options page load the site files they find in the manifest's `content_scripts`
(`src/sites-loader.js`), so the new toggle and popup copy appear automatically.

Defaults filled in by `definePostSite()` (override any of them in the definition):

- `postSelectors: [".post"]` – each match is one post. If nothing matches,
  `fallbackSelectors: [".entry-title", "article"]` is tried instead.
- `titleSelectors` – the title link is looked for as `h2 a[rel~="bookmark"]`, `h2 a[href]`,
  `h1 a[rel~="bookmark"]`, `h1 a[href]`, `h3 a[rel~="bookmark"]`, then as `h2`, `h1` or
  `.entry-title`.
- `excludeSelector` – posts inside `.sidebar`, `#comments`, `nav`, `header` or `footer` are
  skipped.
- `parseTitle(rawTitle, post)` must return the query string, or an object with a `query`
  property. `core.parseSceneSourceTitle` / `core.sceneSourceSearchQuery` already strip release
  tags, resolutions, codecs and episode markers.
- `placeButton(item, host)` – optional; controls where the button is inserted. The default
  places it right after the title link, inside the post's heading.
- `buttonLabel` – optional text for the button; defaults to "Open in Seerr".

### Sites that need their own UI

For pages that are not a list of posts, register a site with `mount(runtime)` instead of
`parseTitle` – see `src/sites/justwatch.js`. The engine hands the site a `runtime` object:

- `runtime.isEnabled()`, `runtime.onSettingsChange(fn)` – the site's on/off toggle and Seerr URL
  changes from storage.
- `runtime.seerrBaseUrl`, `runtime.searchUrl(query)`, `runtime.openSearch(query)` – opens the
  Seerr search tab, or the setup dialog first when no URL is set.
- `runtime.createIcon(gradientId)`, `runtime.svgNode(name, attributes)` – the shared Seerr moon
  icon and an SVG element helper.
- `runtime.toast(message)` – the shared error toast.

A `mount` site can also define `getPageInfo()` (returns `{ site, title, isTitlePage, ... }`) and
`popup: { titleLabel, pageHint, listHint }` for the toolbar popup.

## Project Layout

```
justwatch-scenesource-seerr/
├─ manifest.json          # one manifest; tools/build.py tailors it per browser
├─ src/
│  ├─ core.js             # Seerr URL builders + JustWatch / SceneSource title parsing
│  ├─ registry.js         # site registry + definePostSite() helper used by site files
│  ├─ engine.js           # shared content-script engine (buttons, dialog, toast, popup messages)
│  ├─ sites-loader.js     # lets popup/options load the site files listed in the manifest
│  └─ sites/
│     ├─ justwatch.js     # JustWatch: floating button on title pages
│     └─ scnsrc.js        # SceneSource: button next to every post
├─ popup/                 # toolbar popup (driven by the registered sites' metadata)
├─ options/               # Seerr URL + one toggle per registered site (built at runtime)
├─ icons/                 # original icons from upstream
├─ docs/                  # GitHub Pages site: landing page, downloads, assets, privacy policy
├─ .github/               # GitHub Actions CI workflow and issue templates
├─ store/                 # publishing kit: listing copy, images, privacy policy, upload zips
├─ tests/                 # unit tests, fixtures, Chromium E2E, Firefox smoke test
├─ tools/
│  ├─ build.py            # builds dist/chrome, dist/firefox, zips, store/upload and docs/downloads
│  ├─ store-assets.mjs    # generates store/screenshots and store/promo, mirrors docs/assets
│  └─ publish-github.ps1  # fills in GitHub username links, commits and pushes to GitHub
├─ GITHUB.md              # publishing to GitHub + GitHub Pages walkthrough
└─ LICENSE                # MIT (upstream notice retained)
```

## Changes From Upstream 0.1.0

- `manifest.json` – renamed to **JustWatch & SceneSource Add to Seerr**; added the `scnsrc.me`
  content script and host permissions (http + https, `www` + apex); new Gecko add-on ID.
- `src/core.js` – added `resolveSeerrBaseUrl`, `DEFAULT_SEERR_BASE_URL`, and
  `parseSceneSourceTitle` / `sceneSourceSearchQuery`.
- JustWatch – floating button kept from upstream; now uses the shared setup dialog and toast, and
  uses the default Seerr URL when none is stored.
- SceneSource – per-post button after each title link, setup dialog, toast, DOM observer.
- Popup and settings – SceneSource-aware copy, prefilled default URL, one show/hide toggle per
  site.
- **0.3.0 – pluggable sites:** content scripts split into `src/engine.js` (shared behaviour),
  `src/registry.js` and one small file per site in `src/sites/`. The settings page builds its
  toggles from the registered sites, the popup takes its copy from them, and `src/sites-loader.js`
  loads the site files listed in `manifest.json`. The build script also removes stale packages.
- Added `tests/`, `tools/build.py`, `README.md`, `LICENSE` and `.gitignore`.

## Development

```powershell
# Build dist/chrome, dist/firefox, Chrome zip, Firefox xpi/zip
python tools/build.py

# Unit tests (Node 20+)
node --test tests/

# Chromium end-to-end test (loads dist/chrome, uses tests/fixtures/scnsrc-home.html)
# Prefers Edge on Windows, then Chrome; override with CHROME_PATH.
# Recent branded Chrome builds may ignore --load-extension, so Edge is tried first.
node tests/e2e-chrome.mjs

# Firefox lint
npx web-ext lint --source-dir dist/firefox

# Firefox headless smoke test (uses web-ext; needs Firefox installed)
node tests/e2e-firefox.mjs

# Regenerate the store listing images (screenshots + promo tiles) and docs/assets
node tools/store-assets.mjs

# Publish to GitHub (fills in slydogsz, commits, pushes)
.\tools\publish-github.ps1 -GitHubUser slydogsz
```

`tests/core.test.mjs` covers title cleanup and Seerr URLs; `tests/sites.test.mjs` covers the site
registry, host matching and the site definitions. The Chromium end-to-end test covers: 17 buttons
injected on the captured SceneSource homepage, title cleanup for TV and movie posts, opening the
expected Seerr search URLs, dynamic post insertion, the options page URL update and dynamically
built site toggles, and the setup dialog. The Firefox test loads the Firefox build into a
temporary profile and verifies the buttons are injected there as well. The same steps run in GitHub
Actions (`.github/workflows/ci.yml`) on every push and pull request.

## Credits & License

Based on **JustWatch Add to Seerr** v0.1.0 by CheesyFrog Technologies / vahnx (MIT License),
downloaded from the Chrome Web Store and Firefox Add-ons listings linked above. The original
extension and this fork are not affiliated with or endorsed by JustWatch or Seerr.

Released under the MIT License; see [LICENSE](LICENSE).
