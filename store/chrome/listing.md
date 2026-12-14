# Chrome Web Store Listing — JustWatch & SceneSource Add to Seerr

Everything to copy/paste into the Chrome Web Store Developer Dashboard
(<https://chrome.google.com/webstore/devconsole>) for version **0.3.0**.

## Store listing tab

**Name** (35 / 75 characters — comes from the manifest)

```
JustWatch & SceneSource Add to Seerr
```

**Short description** (80 / 132 characters — comes from the manifest `description`)

```
Open a JustWatch title or a SceneSource post in your configured Seerr instance.
```

**Detailed description** (plain text, ~1,800 / 16,000 characters)

```
Open a movie or TV show in your Seerr instance straight from the page you are browsing.

JustWatch & SceneSource Add to Seerr adds an "Open in Seerr" button to:

• JustWatch — a floating button on every movie and TV title page.
• SceneSource (scnsrc.me) — a button next to every post title on the homepage, category, archive and search pages, and on single-post pages.

Click a button and a new tab opens your Seerr instance's own search page for the title. Pick the matching movie or show and request it as usual. No API key and no sign-in inside the extension.

SMART SEARCH QUERIES

SceneSource post titles are full of release tags. The extension strips them before searching, so

  "The Gilded Age S04E01 Ring the Bells 1080p AMZN WEB-DL DDP5.1 Atmos H.264-FLUX"

becomes a search for "The Gilded Age", and

  "Resident Evil 2026 AMZN WEB H264-MUSiCANA"

becomes "Resident Evil 2026". Season and episode markers (S04E01, S02, 1x02, Season 4) and dot-separated scene names are recognised.

WORKS WITH YOUR OWN SEERR

Enter your Seerr base URL once. The extension comes pre-filled with https://shows.ellercomp.com/ — change it to your own server any time in the popup, the settings page or the first-run dialog. The URL is stored only in your browser. The toolbar popup shows the title on the current page and opens Seerr in one click, and each site's buttons can be switched on or off separately in the settings.

PRIVACY

No accounts, no analytics, no tracking, no ads. The extension stores only your Seerr URL and button preferences on your device and sends the search query only to the Seerr server you choose.

JustWatch & SceneSource Add to Seerr is not affiliated with or endorsed by JustWatch, SceneSource or Seerr. SceneSource support is added on top of the MIT-licensed JustWatch Add to Seerr extension.
```

**Category:** Entertainment (alternatives: Search Tools or Tools)

**Language:** English (United States)

**Store icon:** `icons/icon-128.png` — taken from the package automatically (128×128 PNG)

**Screenshots** — upload these four files from `store/screenshots/` in this order (1280×800 PNG):

1. `store/screenshots/01-scenesource-posts.png` — SceneSource listing with a button next to every post
2. `store/screenshots/02-justwatch-button.png` — JustWatch title page with the floating button
3. `store/screenshots/03-settings.png` — settings page (Seerr URL + site toggles)
4. `store/screenshots/04-popup.png` — toolbar popup

**Small promo tile** (440×280): `store/promo/small-tile-440x280.png`

**Marquee promo tile** (1400×560, optional): `store/promo/marquee-1400x560.png`

## Privacy tab

**Single purpose description**

```
Open a search on the user's configured Seerr instance for the movie or show on the JustWatch title page or SceneSource post they are viewing, in a new tab.
```

**Permission justification — `storage`**

```
Stores the user's Seerr base URL and the on/off preference for each site's button locally in extension storage (chrome.storage.local). Nothing is sent off the device.
```

**Host permission justification — `https://justwatch.com/*`, `https://*.justwatch.com/*`, `https://www.scnsrc.me/*`, `https://scnsrc.me/*`, `http://www.scnsrc.me/*`, `http://scnsrc.me/*`**

```
Content scripts run only on justwatch.com and scnsrc.me. They add the "Open in Seerr" button to JustWatch title pages and to SceneSource posts, and read the page title or post titles on the device to build the Seerr search link. No data leaves the browser; no other sites are accessed.
```

**Are you using remote code?** No, I am not using Remote Code.

**Data usage / data collection:** leave every data-type checkbox unchecked — the extension
collects no user data (the Seerr URL and toggles live in local storage and are never transmitted
to the developer).

**Privacy policy URL:** `https://slydogsz.github.io/justwatch-scenesource-seerr/privacy-policy.html`
(the GitHub Pages copy of `store/privacy-policy.html`; see "Hosting the privacy policy" in
`store/PUBLISHING.md` for other hosts). Recommended even though no data is collected; required if
you tick any data-collection category.

**Certification checkboxes:** tick all of them.

## Distribution tab

- **Visibility:** Public
- **Pricing:** Free
- **Regions:** All regions

## Test instructions tab

Not required — there is no sign-in. If you want to add a note for reviewers:

```
No account or API key is required. After installing, open a JustWatch title page (for example https://www.justwatch.com/us/tv-show/the-gilded-age) to see the floating "Open in Seerr" button, or https://www.scnsrc.me/ to see a button next to every post title. Buttons open https://shows.ellercomp.com/search?query=<title> in a new tab by default; the Seerr URL can be changed in the popup or the extension settings.
```

## What's new (release notes for updates)

For a future version bump:

```
Added ...
Fixed ...
```

For the first version the field is not shown.
