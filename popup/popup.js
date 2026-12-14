(function () {
  "use strict";

  const extensionApi = globalThis.browser || globalThis.chrome;
  const core = globalThis.JustWatchAddToSeerrCore;
  const registry = globalThis.AddToSeerr;
  const form = document.getElementById("settings-form");
  const urlInput = document.getElementById("seerr-url");
  const openButton = document.getElementById("open-seerr");
  const optionsButton = document.getElementById("open-options");
  const titleLabel = document.getElementById("current-title-label");
  const titleDisplay = document.getElementById("current-title");
  const status = document.getElementById("status");
  const httpWarning = document.getElementById("http-warning");
  let activeTabId;
  let currentTitle = "";
  let savedUrl = "";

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

  function storageGet() {
    return callApi(extensionApi.storage.local.get.bind(extensionApi.storage.local), "seerrBaseUrl");
  }

  function storageSet(settings) {
    return callApi(extensionApi.storage.local.set.bind(extensionApi.storage.local), settings);
  }

  function queryActiveTab() {
    return callApi(extensionApi.tabs.query.bind(extensionApi.tabs), { active: true, currentWindow: true });
  }

  function sendTabMessage(tabId, message) {
    return callApi(extensionApi.tabs.sendMessage.bind(extensionApi.tabs), tabId, message);
  }

  function createTab(url) {
    return callApi(extensionApi.tabs.create.bind(extensionApi.tabs), { url });
  }

  async function loadPageTitle() {
    const [tab] = await queryActiveTab();
    activeTabId = tab?.id;
    if (activeTabId === undefined) throw new Error("No active tab found.");
    const pageInfo = await sendTabMessage(activeTabId, { type: "GET_PAGE_INFO" });
    currentTitle = pageInfo?.title || "";
    showPageInfo(pageInfo, currentTitle);
    updateOpenButton();
  }

  function supportedPagesHint() {
    const labels = (registry?.sites() || []).map((site) => site.label).filter(Boolean);
    return labels.length
      ? `Open a ${labels.join(" or ")} page to use this popup.`
      : "Open a supported page to use this popup.";
  }

  function showPageInfo(pageInfo, title) {
    const site = registry?.getSite(pageInfo?.site) || null;
    const copy = site?.popup || {};
    if (title) {
      titleLabel.textContent = copy.titleLabel || "Current page";
      titleDisplay.textContent = title;
      return;
    }
    if (site) {
      titleLabel.textContent = site.label;
      titleDisplay.textContent = (pageInfo?.postCount || 0) > 1
        ? copy.listHint || "Use the Open in Seerr button next to an item on this page."
        : copy.pageHint || `Open a ${site.label} page to use this popup.`;
      return;
    }
    titleLabel.textContent = "Current page";
    titleDisplay.textContent = supportedPagesHint();
  }

  function updateOpenButton() {
    openButton.disabled = !currentTitle || !urlInput.value.trim();
    httpWarning.hidden = !urlInput.value.trim().toLowerCase().startsWith("http://");
  }

  async function saveUrl() {
    const value = urlInput.value.trim();
    const seerrBaseUrl = value ? core.normalizeSeerrBaseUrl(value) : "";
    urlInput.value = seerrBaseUrl;
    updateOpenButton();
    if (seerrBaseUrl === savedUrl) return seerrBaseUrl;
    await storageSet({ seerrBaseUrl });
    savedUrl = seerrBaseUrl;
    status.textContent = seerrBaseUrl ? `Saved ${seerrBaseUrl}` : "Seerr URL cleared.";
    return seerrBaseUrl;
  }

  function saveFromField() {
    saveUrl().catch((error) => {
      status.textContent = error.message || "Could not save the Seerr URL.";
    });
  }

  function init() {
    storageGet().then((settings) => {
      savedUrl = core.resolveSeerrBaseUrl(settings.seerrBaseUrl);
      urlInput.value = savedUrl;
      updateOpenButton();
    }).catch(() => {
      status.textContent = "Could not load saved settings.";
    });

    loadPageTitle().catch(() => {
      currentTitle = "";
      showPageInfo(null, "");
      updateOpenButton();
    });

    urlInput.addEventListener("input", updateOpenButton);
    // "change" fires when the field loses focus; submit covers pressing Enter.
    urlInput.addEventListener("change", saveFromField);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      saveFromField();
    });

    openButton.addEventListener("click", async () => {
      try {
        await saveUrl();
        const result = await sendTabMessage(activeTabId, { type: "GET_SEERR_SEARCH_URL" });
        if (!result?.url) throw new Error(result?.error || "Could not build the Seerr search link.");
        await createTab(result.url);
        status.textContent = "Opened Seerr search in a new tab.";
      } catch (error) {
        status.textContent = error.message || "Could not open Seerr.";
      }
    });

    optionsButton.addEventListener("click", () => {
      extensionApi.runtime.openOptionsPage();
    });
  }

  Promise.resolve(globalThis.AddToSeerrSitesReady).then(init);
})();
