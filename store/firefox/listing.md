# Firefox Add-ons (AMO) Listing — JustWatch & SceneSource Add to Seerr

Everything to fill in at <https://addons.mozilla.org/developers/> → **Submit a New Add-on** →
**On this site** (listed on AMO) for version **0.3.0**.

## Step 1 — Upload version

- **File:** `store/upload/justwatch-scenesource-add-to-seerr-0.3.0-firefox.zip`
  (same bytes as `dist/justwatch-scenesource-add-to-seerr-0.3.0-firefox.xpi`; AMO accepts both).
- **Validator:** passes with 0 errors, 0 warnings, 0 notices. To confirm yourself:
  `npx web-ext lint --source-dir dist/firefox`.
- **Compatible platforms:** Firefox for Desktop and Firefox for Android (the manifest declares
  `gecko_android`). Untick Firefox for Android if you would rather list it for desktop only.
- **Do you need to submit source code?** No. The package is unminified, readable source —
  `tools/build.py` only copies files. Choose **No**.
- **Requires payment, non-free services or additional hardware?** No. (Seerr is often self-hosted,
  but the extension itself is free and needs no paid service.)

## Step 2 — Describe add-on

**Name** (35 / 45 characters)

```
JustWatch & SceneSource Add to Seerr
```

**Add-on URL** (suggested; must be unique on AMO)

```
justwatch-scenesource-add-to-seerr
```

If that slug is taken, add a suffix such as `justwatch-scenesource-add-to-seerr-fork` or
`justwatch-scenesource-seerr`.

**Summary** (80 / 132 characters)

```
Open a JustWatch title or a SceneSource post in your configured Seerr instance.
```

**Description** (AMO renders Markdown)

```
Open a movie or TV show in your **Seerr** instance straight from the page you are browsing.

This add-on adds an **Open in Seerr** button to:

- **JustWatch** — a floating button on every movie and TV title page.
- **SceneSource** (scnsrc.me) — a button next to every post title on the homepage, category, archive and search pages, and on single-post pages.

Click a button and a new tab opens your Seerr instance's own search page for the title. Pick the matching movie or show and request it as usual. No API key and no sign-in inside the add-on.

### Smart search queries

SceneSource post titles are full of release tags. They are stripped before searching, so
`The Gilded Age S04E01 Ring the Bells 1080p AMZN WEB-DL DDP5.1 Atmos H.264-FLUX` becomes a search for
`The Gilded Age`, and `Resident Evil 2026 AMZN WEB H264-MUSiCANA` becomes `Resident Evil 2026`.
Season and episode markers (`S04E01`, `S02`, `1x02`, `Season 4`) and dot-separated scene names are recognised.

### Works with your own Seerr

Enter your Seerr base URL once. Type a URL, host name or IP address and port in the settings page, the popup or the first-run dialog. Signing in to Seerr from the settings page is optional, and your password is not saved.
The URL is stored only in your browser. The toolbar popup shows the title on the current page and
opens Seerr in one click, and each site's buttons can be switched on or off separately.

### Privacy

No accounts, no analytics, no tracking, no ads, no data collection. The add-on stores only your
Seerr URL and button preferences on your device and sends the search query only to the Seerr
server you choose.

JustWatch & SceneSource Add to Seerr is not affiliated with or endorsed by JustWatch, SceneSource
or Seerr. SceneSource support is added on top of the MIT-licensed JustWatch Add to Seerr extension.
```

**Categories**

- Firefox: **Search Tools** and **Photos, Music & Videos**
- Firefox for Android: **Search Tools** and **Photos, Music & Videos**

**Support email:** `support@ellercomp.com` (replace with the address you want public)

**Support website / Homepage:** `https://slydogsz.github.io/justwatch-scenesource-seerr/`
(the GitHub Pages site; or use the source repository
`https://github.com/slydogsz/justwatch-scenesource-seerr` if you prefer).

**License:** MIT (the `LICENSE` file is inside the package)

**This add-on has a privacy policy:** tick the box and paste
`https://slydogsz.github.io/justwatch-scenesource-seerr/privacy-policy.html` (the
GitHub Pages copy of `store/privacy-policy.html`; see "Hosting the privacy policy" in
`store/PUBLISHING.md` for other hosts). The manifest declares
`data_collection_permissions.required: ["none"]`, which matches the policy.

**Notes for reviewers**

```
JustWatch & SceneSource Add to Seerr adds an "Open in Seerr" button to justwatch.com title pages and to posts on scnsrc.me. Clicking the button opens the user's configured Seerr search page in a new tab (for example https://shows.ellercomp.com/search?query=The+Gilded+Age). The only API calls are optional sign-in, sign-out and status checks to the user's own Seerr server, made from the settings page. The password is not stored. The only stored settings are the Seerr base URL and the button toggles (storage.local). No data is collected by or transmitted to the developer, and the code is plain unminified JavaScript, so no source package is needed.
```

**Release notes** (first version)

```
First public release: "Open in Seerr" button on JustWatch title pages and next to every SceneSource post; release-tag cleanup so Seerr is searched for the show or movie name; configurable Seerr URL (address or IP and port); toolbar popup; separate on/off toggle per site.
```

## Step 3 — Submit

Click **Submit Version**. Validation and signing are automatic; the first version of a new add-on
is then reviewed by a Mozilla reviewer (usually within a day or two). You receive an email when it
is approved and listed.

## Updating later

Bump `version` in `manifest.json`, run `python tools/build.py`, then on the add-on's page on AMO
use **Upload New Version** → upload the new `-firefox.zip` from `store/upload/` → add release notes.
Uploading on the same add-on page keeps it as an update rather than a new listing.
