(function () {
  "use strict";

  // Shared content-script engine. It reads the site definition registered by the
  // current site's script (src/sites/*.js) and runs everything generic: settings,
  // the inline "Open in Seerr" button, the setup dialog, the toast and popup messages.

  const core = globalThis.JustWatchAddToSeerrCore;
  const registry = globalThis.AddToSeerr;
  if (!core || !registry) return;

  const extensionApi = globalThis.browser || globalThis.chrome;
  const HOST_ATTRIBUTE = "data-jw-seerr-host";
  const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

  // Only the site script for the current domain is injected, but match here as well in
  // case one content-script entry lists several sites.
  const site = registry.sites().find((candidate) => candidate.matches(window.location.href));
  if (!site) return;

  const localStore = extensionApi?.storage?.local;

  let seerrBaseUrl = core.resolveSeerrBaseUrl(undefined);
  let enabled = site.defaultEnabled !== false;
  const settingsListeners = [];

  function svgNode(name, attributes = {}) {
    const element = document.createElementNS(SVG_NAMESPACE, name);
    for (const [attribute, value] of Object.entries(attributes)) element.setAttribute(attribute, value);
    return element;
  }

  function createIcon(gradientId) {
    const icon = svgNode("svg", { viewBox: "0 0 128 128", class: "icon", "aria-hidden": "true", focusable: "false" });
    const definitions = svgNode("defs");
    const gradient = svgNode("linearGradient", { id: gradientId, x1: "8%", y1: "4%", x2: "96%", y2: "100%" });
    gradient.append(
      svgNode("stop", { offset: "0%", "stop-color": "#c78df6" }),
      svgNode("stop", { offset: "52%", "stop-color": "#9565f1" }),
      svgNode("stop", { offset: "100%", "stop-color": "#6673f4" })
    );
    definitions.append(gradient);
    icon.append(
      definitions,
      svgNode("circle", { cx: "64", cy: "64", r: "63", fill: `url(#${gradientId})` }),
      svgNode("circle", { cx: "67", cy: "69", r: "39", fill: "#090913" }),
      svgNode("circle", { cx: "45", cy: "46", r: "28", fill: `url(#${gradientId})` }),
      svgNode("path", {
        d: "M25 43C32 24 48 12 68 10",
        fill: "none",
        stroke: "#f0d8ff",
        "stroke-linecap": "round",
        "stroke-width": "6",
        opacity: "0.72",
      })
    );
    return icon;
  }

  const INLINE_BUTTON_STYLE = `
    :host {
      all: initial;
      display: inline-block !important;
      vertical-align: middle;
      margin-left: 8px;
      line-height: 1;
      font-size: 12px;
      white-space: nowrap;
    }
    .btn {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 4px 9px 4px 7px; border: 1px solid #3f2469; border-radius: 5px;
      background: #6937b9; color: #fff;
      font: 600 12px/1.2 system-ui, -apple-system, "Segoe UI", sans-serif;
      letter-spacing: normal; text-transform: none; white-space: nowrap;
      cursor: pointer; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
    }
    .btn:hover { background: #572c9b; color: #fff; }
    .btn:focus-visible { outline: 3px solid #f0b429; outline-offset: 2px; }
    .icon { display: block; width: 14px; height: 14px; flex: 0 0 14px; background: transparent; }
    .label { display: inline-block; }
  `;

  function toast(message) {
    const host = document.createElement("div");
    host.setAttribute("data-jw-seerr-toast", "1");
    host.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;pointer-events:none;";
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = "div{background:#1b1530;color:#fff;font:600 13px/1.3 system-ui,sans-serif;padding:9px 14px;border-radius:6px;border:1px solid #3f2469;box-shadow:0 4px 16px rgba(0,0,0,.4);max-width:min(360px,80vw);}";
    const box = document.createElement("div");
    box.textContent = message;
    shadow.append(style, box);
    document.documentElement.append(host);
    globalThis.setTimeout(() => host.remove(), 4000);
  }

  let setupDialog = null;

  function ensureSetupDialog() {
    if (setupDialog) return setupDialog;

    const host = document.createElement("div");
    host.setAttribute("data-jw-seerr-dialog", "1");
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `
      :host { all: initial; position: fixed; inset: 0; z-index: 2147483647; display: block; font: 14px/1.3 system-ui, -apple-system, "Segoe UI", sans-serif; }
      :host([hidden]) { display: none; }
      .backdrop { position: fixed; inset: 0; background: rgba(10, 7, 20, 0.58); display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box; }
      form { display: grid; gap: 9px; width: min(320px, 100%); box-sizing: border-box; padding: 16px; border: 1px solid #3f2469; border-radius: 8px; background: #1b1530; color: #fff; box-shadow: 0 10px 34px rgba(0, 0, 0, 0.45); }
      h2 { margin: 0 0 2px; font: 700 16px/1.25 system-ui, sans-serif; color: #fff; }
      .hint { margin: 0; color: #cfc4e2; font-size: 12px; line-height: 1.4; overflow-wrap: anywhere; }
      label { display: grid; gap: 6px; font-weight: 600; font-size: 13px; }
      input { box-sizing: border-box; width: 100%; font: 14px/1.3 system-ui, sans-serif; padding: 8px 9px; border: 1px solid #6b5a8e; border-radius: 4px; background: #fff; color: #111; }
      .warning { margin: 0; font-size: 12px; color: #f0b429; }
      .warning[hidden] { display: none; }
      .row { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
      .row button { padding: 8px 12px; border-radius: 4px; font: 600 13px/1.2 system-ui, sans-serif; cursor: pointer; }
      .save { border: 1px solid #3f2469; background: #6937b9; color: #fff; }
      .save:hover { background: #572c9b; }
      .cancel { border: 1px solid #6b5a8e; background: transparent; color: #ddd; }
      button:focus-visible, input:focus-visible { outline: 3px solid #f0b429; outline-offset: 2px; }
      .error { margin: 0; min-height: 1em; font-size: 12px; color: #ffb86b; }
    `;

    const backdrop = document.createElement("div");
    backdrop.className = "backdrop";
    const form = document.createElement("form");
    form.noValidate = true;
    form.setAttribute("role", "dialog");
    form.setAttribute("aria-modal", "true");
    form.setAttribute("aria-labelledby", "jw-seerr-dialog-title");
    const title = document.createElement("h2");
    title.id = "jw-seerr-dialog-title";
    title.textContent = "Your Seerr URL";
    const hint = document.createElement("p");
    hint.className = "hint";
    hint.textContent = "Used for the Open in Seerr buttons on this site. You can change it later in the extension settings.";
    const label = document.createElement("label");
    label.textContent = "Seerr address";
    const input = document.createElement("input");
    input.type = "text";
    input.inputMode = "url";
    input.required = true;
    input.spellcheck = false;
    input.autocomplete = "url";
    input.placeholder = "192.168.1.10:5055 or https://seerr.example.com";
    label.append(input);
    const warning = document.createElement("p");
    warning.className = "warning";
    warning.hidden = true;
    warning.textContent = "This connection is unencrypted. Use only on a network you trust.";
    const errorLine = document.createElement("p");
    errorLine.className = "error";
    errorLine.setAttribute("aria-live", "polite");
    const row = document.createElement("div");
    row.className = "row";
    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "cancel";
    cancelButton.textContent = "Cancel";
    const saveButton = document.createElement("button");
    saveButton.type = "submit";
    saveButton.className = "save";
    saveButton.textContent = "Save & open";
    row.append(cancelButton, saveButton);
    form.append(title, hint, label, warning, errorLine, row);
    backdrop.append(form);
    shadow.append(style, backdrop);
    host.hidden = true;
    document.documentElement.append(host);

    const close = () => {
      host.hidden = true;
      setupDialog.pendingQuery = "";
    };
    cancelButton.addEventListener("click", close);
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) close();
    });
    form.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
    });
    input.addEventListener("input", () => {
      warning.hidden = !/^http:\/\//i.test(input.value.trim());
      errorLine.textContent = "";
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const query = setupDialog.pendingQuery;
      if (!query) {
        close();
        return;
      }
      let baseUrl;
      let searchUrl;
      try {
        baseUrl = core.normalizeSeerrBaseUrl(input.value);
        searchUrl = core.buildSeerrSearchUrl(baseUrl, query);
      } catch (error) {
        errorLine.textContent = error.message || "Enter a valid Seerr URL.";
        return;
      }
      // Open before the async save so the click still counts as a user gesture.
      window.open(searchUrl, "_blank", "noopener,noreferrer");
      seerrBaseUrl = baseUrl;
      close();
      if (localStore) localStore.set({ seerrBaseUrl: baseUrl }).catch(() => toast("Could not save the Seerr URL."));
    });

    setupDialog = { host, shadow, form, input, warning, errorLine, close, pendingQuery: "" };
    return setupDialog;
  }

  function openSetupDialog(query) {
    const dialog = ensureSetupDialog();
    dialog.pendingQuery = query;
    dialog.input.value = seerrBaseUrl || core.defaultSeerrBaseUrl;
    dialog.warning.hidden = !/^http:\/\//i.test(dialog.input.value.trim());
    dialog.errorLine.textContent = "";
    dialog.host.hidden = false;
    dialog.input.focus?.();
    dialog.input.select?.();
  }

  // Opens the Seerr search page for a query. When no Seerr URL is set, the setup dialog
  // asks for one first and then opens the search page. Throws on an unusable URL/query.
  function openSearch(query) {
    if (!seerrBaseUrl) {
      openSetupDialog(query);
      return;
    }
    window.open(core.buildSeerrSearchUrl(seerrBaseUrl, query), "_blank", "noopener,noreferrer");
  }

  function loadSettings() {
    if (!localStore) return Promise.resolve();
    return Promise.resolve(localStore.get(["seerrBaseUrl", site.settingKey])).then((settings) => {
      seerrBaseUrl = core.resolveSeerrBaseUrl(settings?.seerrBaseUrl);
      enabled = settings?.[site.settingKey] !== false;
    }).catch(() => {});
  }

  function handleStorageChange(changes, areaName) {
    if (areaName !== "local" || !changes) return;
    let changed = false;
    if (changes.seerrBaseUrl) {
      seerrBaseUrl = core.resolveSeerrBaseUrl(changes.seerrBaseUrl.newValue);
      changed = true;
    }
    if (site.settingKey && changes[site.settingKey]) {
      enabled = changes[site.settingKey].newValue !== false;
      changed = true;
    }
    if (changed) for (const listener of settingsListeners) listener({ seerrBaseUrl, enabled });
  }

  function getPageInfo() {
    if (site.getPageInfo) return site.getPageInfo();
    const posts = site.collect ? site.collect(document) : [];
    if (posts.length === 1) {
      return { site: site.id, title: posts[0].query, rawTitle: posts[0].rawTitle, isTitlePage: true, postCount: 1 };
    }
    return { site: site.id, title: "", rawTitle: "", isTitlePage: false, postCount: posts.length };
  }

  function getSearchUrl() {
    const info = getPageInfo();
    if (!info.title) return { error: site.popup?.pageHint || "Open a supported page first." };
    if (!seerrBaseUrl) return { error: "Set your Seerr URL in the extension settings." };
    try {
      return { url: core.buildSeerrSearchUrl(seerrBaseUrl, info.title) };
    } catch (error) {
      return { error: error.message || "Could not build the Seerr link" };
    }
  }

  // ---- standard per-post mode: a button next to every item returned by site.collect() ----

  function createInlineButton(item) {
    const host = document.createElement("span");
    host.setAttribute(HOST_ATTRIBUTE, "1");
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = INLINE_BUTTON_STYLE;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.title = `Search Seerr for “${item.query}”`;
    button.setAttribute("aria-label", `Open ${item.query} in Seerr`);
    const label = document.createElement("span");
    label.className = "label";
    label.textContent = site.buttonLabel || "Open in Seerr";
    button.append(createIcon("jw-seerr-purple"), label);
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      try {
        openSearch(item.query);
      } catch (error) {
        toast(error.message || "Could not build the Seerr link.");
      }
    });
    shadow.append(style, button);
    return host;
  }

  function removeButtons() {
    document.querySelectorAll(`[${HOST_ATTRIBUTE}]`).forEach((node) => node.remove());
  }

  function placeInlineButton(item, host) {
    if (item.anchor && item.heading.contains(item.anchor)) item.anchor.insertAdjacentElement("afterend", host);
    else item.heading.append(host);
  }

  function observeDom(callback) {
    let scheduled = false;
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      globalThis.setTimeout(() => {
        scheduled = false;
        callback();
      }, 150);
    };
    const observeBody = () => new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    if (document.body) observeBody();
    else document.addEventListener("DOMContentLoaded", observeBody, { once: true });
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) callback();
    });
  }

  function startPostSite() {
    function sync() {
      if (!enabled) {
        removeButtons();
        return;
      }
      for (const item of site.collect(document)) {
        if (!item.heading) continue;
        if (item.heading.querySelector(`[${HOST_ATTRIBUTE}]`)) continue;
        const host = createInlineButton(item);
        if (site.placeButton) site.placeButton(item, host);
        else placeInlineButton(item, host);
      }
    }
    settingsListeners.push(sync);
    observeDom(sync);
    sync();
  }

  // Runtime handed to sites that render their own UI (site.mount(runtime)).
  const runtime = {
    site,
    get seerrBaseUrl() { return seerrBaseUrl; },
    isEnabled: () => enabled,
    searchUrl: (query) => core.buildSeerrSearchUrl(seerrBaseUrl, query),
    openSearch,
    toast,
    svgNode,
    createIcon,
    onSettingsChange(listener) { settingsListeners.push(listener); },
  };

  if (extensionApi?.runtime?.onMessage) {
    extensionApi.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message?.type === "GET_PAGE_INFO") {
        const info = getPageInfo();
        if (globalThis.browser) return Promise.resolve(info);
        sendResponse(info);
        return undefined;
      }
      if (message?.type !== "GET_SEERR_SEARCH_URL") return undefined;
      const answer = loadSettings().then(getSearchUrl);
      if (globalThis.browser) return answer;
      answer.then(sendResponse);
      return true;
    });
  }

  extensionApi?.storage?.onChanged?.addListener(handleStorageChange);

  loadSettings().then(() => {
    if (site.mount) site.mount(runtime);
    else startPostSite();
  });
})();
