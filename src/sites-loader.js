(function () {
  "use strict";

  // Extension pages (popup, options) load the site definitions from the manifest's
  // content-script entries. Adding a file to src/sites/ and listing it in manifest.json
  // is therefore enough for its toggle, popup copy and metadata to show up.
  // Content scripts do not load this file; they list the site scripts directly.

  const api = globalThis.browser || globalThis.chrome;

  function siteScriptsFromManifest() {
    const files = [];
    for (const entry of api?.runtime?.getManifest?.()?.content_scripts || []) {
      for (const file of entry.js || []) {
        if (/^src\/sites\/[^/]+\.js$/.test(file) && !files.includes(file)) files.push(file);
      }
    }
    return files;
  }

  function loadScript(file) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = api.runtime.getURL(file);
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Could not load ${file}`));
      document.head.append(script);
    });
  }

  globalThis.AddToSeerrSitesReady = api?.runtime?.getURL
    ? siteScriptsFromManifest()
      .reduce((chain, file) => chain.then(() => loadScript(file)), Promise.resolve())
      .catch(() => {})
    : Promise.resolve();
})();
