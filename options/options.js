(function () {
  "use strict";

  const extensionApi = globalThis.browser || globalThis.chrome;
  const core = globalThis.JustWatchAddToSeerrCore;
  const registry = globalThis.AddToSeerr;
  const form = document.getElementById("settings-form");
  const urlInput = document.getElementById("seerr-url");
  const status = document.getElementById("status");
  const httpWarning = document.getElementById("http-warning");
  const siteContainer = document.getElementById("site-settings");
  let savedUrl = "";
  urlInput.value = "";

  function callApi(method, ...args) {
    if (globalThis.browser) return method(...args);
    return new Promise((resolve, reject) => {
      method(...args, (result) => {
        const error = extensionApi.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve(result);
      });
    });
  }

  function storageGet(keys) {
    return callApi(extensionApi.storage.local.get.bind(extensionApi.storage.local), keys);
  }

  function storageSet(settings) {
    return callApi(extensionApi.storage.local.set.bind(extensionApi.storage.local), settings);
  }

  function updateHttpWarning() {
    httpWarning.hidden = !urlInput.value.trim().toLowerCase().startsWith("http://");
  }

  // One checkbox per registered site; the copy and IDs come from the site definition.
  function buildSiteToggle(site) {
    const copy = site.options || {};
    const controlId = copy.controlId || `show-${site.id}`;
    const statusId = copy.statusId || `${site.id}-status`;

    const section = document.createElement("section");
    section.className = "preference";
    section.setAttribute("aria-labelledby", `${controlId}-label`);

    const label = document.createElement("label");
    label.className = "checkbox-label";
    label.htmlFor = controlId;
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = controlId;
    checkbox.name = controlId;
    checkbox.checked = true;
    const text = document.createElement("span");
    text.id = `${controlId}-label`;
    text.textContent = copy.label || `Show Open in Seerr buttons on ${site.label}`;
    label.append(checkbox, text);

    const description = document.createElement("p");
    description.className = "description";
    description.textContent = copy.description || "";
    description.hidden = !copy.description;

    const line = document.createElement("p");
    line.id = statusId;
    line.className = "preference-status";
    line.setAttribute("role", "status");
    line.setAttribute("aria-live", "polite");

    section.append(label, description, line);
    siteContainer.append(section);
    return { site, checkbox, line, copy };
  }

  function saveUrl() {
    const value = urlInput.value.trim();
    let seerrBaseUrl = "";
    try {
      if (value) seerrBaseUrl = core.normalizeSeerrBaseUrl(value);
    } catch (error) {
      status.textContent = error.message;
      return Promise.resolve();
    }
    urlInput.value = seerrBaseUrl;
    updateHttpWarning();
    if (seerrBaseUrl === savedUrl) return Promise.resolve();
    return storageSet({ seerrBaseUrl }).then(() => {
      savedUrl = seerrBaseUrl;
      status.textContent = seerrBaseUrl ? `Saved ${seerrBaseUrl}` : "Seerr URL cleared.";
    }).catch(() => {
      status.textContent = "Could not save settings.";
    });
  }

  function init() {
    const sites = registry ? registry.sites() : [];
    const toggles = sites.map(buildSiteToggle);
    const settingKeys = sites.map((site) => site.settingKey).filter(Boolean);

    storageGet(["seerrBaseUrl", ...settingKeys]).then((settings) => {
      savedUrl = core.resolveSeerrBaseUrl(settings.seerrBaseUrl);
      urlInput.value = savedUrl;
      for (const toggle of toggles) toggle.checkbox.checked = settings[toggle.site.settingKey] !== false;
      updateHttpWarning();
    }).catch(() => {
      status.textContent = "Could not load saved settings.";
    });

    urlInput.addEventListener("input", updateHttpWarning);

    for (const toggle of toggles) {
      const { site, checkbox, line, copy } = toggle;
      if (!site.settingKey) continue;
      checkbox.addEventListener("change", () => {
        checkbox.disabled = true;
        const value = checkbox.checked;
        storageSet({ [site.settingKey]: value }).then(() => {
          line.textContent = copy.savedMessage || "Setting saved.";
        }).catch(() => {
          checkbox.checked = !value;
          line.textContent = "Could not save this setting.";
        }).finally(() => {
          checkbox.disabled = false;
        });
      });
    }

    // "change" fires when the field loses focus; submit covers pressing Enter.
    urlInput.addEventListener("change", saveUrl);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      saveUrl();
    });
  }

  Promise.resolve(globalThis.AddToSeerrSitesReady).then(init);
})();
