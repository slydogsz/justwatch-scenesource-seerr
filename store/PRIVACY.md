# Privacy Policy — JustWatch & SceneSource Add to Seerr

Last updated: 14 December 2026

JustWatch & SceneSource Add to Seerr ("the extension") is a browser extension for Chrome, Edge
and Firefox. It adds "Open in Seerr" buttons to JustWatch title pages and SceneSource posts so
you can jump to a search on your own Seerr instance.

## What the extension stores

The extension saves two kinds of settings in your browser's local extension storage
(`storage.local`):

- your Seerr base URL (for example `https://shows.ellercomp.com/`), and
- whether the JustWatch and SceneSource buttons are shown.

These settings stay on your device. They are not synced, sent or shared with the developer or
any third party.

## What happens when you click a button

The extension reads the title of the JustWatch page or SceneSource post you are viewing, cleans
release tags from it (for SceneSource), and builds a Seerr search link such as
`https://shows.ellercomp.com/search?query=The+Gilded+Age`. It then opens that link in a new
tab. The request goes directly from your browser to the Seerr server you configured; the
extension does not send the title anywhere else.

## Optional sign-in

If you sign in from the settings page, your user name and password are sent directly to the Seerr
server you entered, and nowhere else. The extension does not save them. Your browser keeps the
session cookie that Seerr returns. Over plain HTTP the password travels unencrypted.

## What the extension does not do

- No analytics, tracking, tracking cookies, advertising or fingerprinting.
- No data is collected, sold, rented or shared by the developer.
- No remote code is loaded; all code is contained in the extension package.
- No account is needed. Signing in to your own Seerr server is optional.

## Permissions

- **Access to your Seerr server** — requested only when you sign in or out, for that host.
- **Storage** — remembers your Seerr URL and button preferences.
- **Access to justwatch.com and scnsrc.me** — lets the extension add its buttons to those pages
  and read the page title or post titles to build the Seerr search link. Page content is read
  only on your device.

## Third parties

Your use of JustWatch and SceneSource is governed by their own privacy policies. The Seerr
instance you connect to is operated by you or by whoever gave you its address; the search query
you open is handled by that server.

## Removing your data

Clearing the extension's storage, or removing the extension, deletes the saved settings from
your browser.

## Changes

If this policy changes, the updated version will be published at this page with a new
"Last updated" date.

## Contact

Questions about this policy: <support@ellercomp.com>
