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
  const portInput = document.getElementById("seerr-port");
  const signInForm = document.getElementById("signin-form");
  const methodInput = document.getElementById("auth-method");
  const userInput = document.getElementById("auth-user");
  const passwordInput = document.getElementById("auth-password");
  const authStatus = document.getElementById("auth-status");
  const seerr = globalThis.SeerrApi;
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
    const value = urlInput.value.trim().toLowerCase();
    httpWarning.hidden = !value.startsWith("http://");
  }

  function fieldUrl() {
    return core.composeSeerrUrl(urlInput.value, portInput.value);
  }

  // Shows a saved URL as separate address and port fields.
  function showUrl(value) {
    if (!value) {
      urlInput.value = "";
      portInput.value = "";
    } else {
      const url = new URL(value);
      portInput.value = url.port;
      url.port = "";
      urlInput.value = url.toString();
    }
    updateHttpWarning();
  }

  // A port typed into the address replaces whatever is in the port field.
  function adoptPortFromAddress() {
    const match = urlInput.value.trim().match(/^(?:[a-z][a-z\d+.-]*:\/\/)?(?:\[[^\]]*\]|[^/?#:]*):(\d+)/i);
    if (match) portInput.value = match[1];
  }

  // Only asks the server who we are once the user has allowed access to it.
  async function refreshAuthStatus() {
    const baseUrl = savedUrl;
    authStatus.textContent = "";
    if (!baseUrl) return;
    let text = "Not signed in.";
    try {
      if (!(await extensionApi.permissions.contains({ origins: [seerr.originPattern(baseUrl)] }))) return;
      const user = await seerr.currentUser(baseUrl);
      text = `Signed in as ${user.displayName || user.email}.`;
    } catch (error) {
      if (error.status !== 401 && error.status !== 403) text = error.message;
    }
    if (baseUrl === savedUrl) authStatus.textContent = text;
  }

  // permissions.request must be the first await, while the click still counts.
  async function withServer(action) {
    try {
      const baseUrl = fieldUrl();
      if (!baseUrl) throw new Error("Enter your server address first.");
      const granted = await extensionApi.permissions.request({ origins: [seerr.originPattern(baseUrl)] });
      if (!granted) throw new Error("The extension needs permission to contact your server.");
      await saveUrl();
      await action(baseUrl);
    } catch (error) {
      authStatus.textContent = error.message;
    }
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
    let seerrBaseUrl = "";
    try {
      seerrBaseUrl = fieldUrl();
    } catch (error) {
      status.textContent = error.message;
      return Promise.resolve();
    }
    showUrl(seerrBaseUrl);
    if (seerrBaseUrl === savedUrl) return Promise.resolve();
    return storageSet({ seerrBaseUrl }).then(() => {
      savedUrl = seerrBaseUrl;
      status.textContent = seerrBaseUrl ? `Saved ${seerrBaseUrl}` : "Seerr URL cleared.";
      refreshAuthStatus();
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
      showUrl(savedUrl);
      refreshAuthStatus();
      for (const toggle of toggles) toggle.checkbox.checked = settings[toggle.site.settingKey] !== false;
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
    urlInput.addEventListener("change", () => {
      adoptPortFromAddress();
      saveUrl();
    });
    portInput.addEventListener("change", saveUrl);

    signInForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const password = passwordInput.value;
      withServer(async (baseUrl) => {
        authStatus.textContent = "Signing in...";
        await seerr.signIn(baseUrl, methodInput.value, userInput.value.trim(), password);
        passwordInput.value = "";
        await refreshAuthStatus();
      });
    });
    document.getElementById("sign-out").addEventListener("click", () => {
      withServer(async (baseUrl) => {
        await seerr.signOut(baseUrl);
        await refreshAuthStatus();
      });
    });
    document.getElementById("open-server").addEventListener("click", () => {
      if (savedUrl) window.open(savedUrl, "_blank", "noopener,noreferrer");
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      saveUrl();
    });
  }

  Promise.resolve(globalThis.AddToSeerrSitesReady).then(init);
})();
