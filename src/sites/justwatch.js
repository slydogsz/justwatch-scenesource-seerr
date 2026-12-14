(function () {
  "use strict";

  // JustWatch: one floating "Open in Seerr" button on movie and TV title pages.
  // JustWatch is a single-page app, so the button follows URL changes.

  const core = globalThis.JustWatchAddToSeerrCore;
  const registry = globalThis.AddToSeerr;
  if (!core || !registry) return;

  const BUTTON_ID = "justwatch-add-to-seerr";

  function currentTitle() {
    const pageUrl = window.location.href;
    if (!core.isTitlePage(pageUrl)) return "";
    const heading = document.querySelector?.("h1")?.textContent || "";
    return core.titleFromPage(pageUrl, document.title, heading);
  }

  const FLOATING_BUTTON_STYLE = `
    :host { all: initial; }
    .wrap {
      position: fixed; right: 20px; bottom: 20px; z-index: 2147483647;
      display: flex; flex-direction: column; align-items: flex-end; gap: 8px;
      font: 14px/1.3 system-ui, sans-serif;
    }
    .open {
      display: inline-flex; align-items: center; gap: 9px;
      border: 1px solid #3f2469; border-radius: 5px; padding: 11px 15px;
      background: #6937b9; color: #fff; font: 600 14px/1.2 system-ui, sans-serif;
      cursor: pointer; box-shadow: 0 2px 8px #0003;
    }
    .open:hover { background: #572c9b; }
    button:focus-visible { outline: 3px solid #f0b429; outline-offset: 2px; }
    .icon { display: block; width: 1.25em; height: 1.25em; flex: 0 0 1.25em; background: transparent; }
  `;

  const site = registry.registerSite({
    id: "justwatch",
    label: "JustWatch",
    settingKey: "showPageButton",
    defaultEnabled: true,
    matches(pageUrl) {
      try {
        const url = new URL(pageUrl);
        const host = url.hostname.toLowerCase();
        return url.protocol === "https:" && (host === "justwatch.com" || host.endsWith(".justwatch.com"));
      } catch {
        return false;
      }
    },
    options: {
      controlId: "show-overlay",
      statusId: "overlay-status",
      label: "Show the floating Open in Seerr button on JustWatch",
      description: "Show or hide the floating Open in Seerr button on movie and TV title pages.",
      savedMessage: "On-page button setting saved.",
    },
    popup: {
      titleLabel: "Current JustWatch title",
      pageHint: "Open a JustWatch movie or TV title page.",
    },
    getPageInfo() {
      const title = currentTitle();
      return { site: "justwatch", title, isTitlePage: Boolean(title) };
    },
    mount(runtime) {
      let lastObservedUrl = window.location.href;

      function removeButton() {
        document.getElementById(BUTTON_ID)?.remove();
      }

      function addButton() {
        if (!runtime.isEnabled()) {
          removeButton();
          return;
        }
        const title = currentTitle();
        if (!title) {
          removeButton();
          return;
        }
        if (document.getElementById(BUTTON_ID)) return;

        const host = document.createElement("div");
        host.id = BUTTON_ID;
        const shadow = host.attachShadow({ mode: "closed" });
        const style = document.createElement("style");
        style.textContent = FLOATING_BUTTON_STYLE;
        const wrap = document.createElement("div");
        wrap.className = "wrap";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "open";
        button.setAttribute("aria-label", `Open ${title} in Seerr`);
        const label = document.createElement("span");
        label.textContent = "Open in Seerr";
        button.append(runtime.createIcon("justwatch-add-to-seerr-purple"), label);
        button.addEventListener("click", () => {
          const current = currentTitle();
          if (!current) {
            runtime.toast(site.popup.pageHint);
            return;
          }
          button.setAttribute("aria-label", `Open ${current} in Seerr`);
          try {
            runtime.openSearch(current);
          } catch (error) {
            runtime.toast(error.message || "Could not build the Seerr link.");
          }
        });
        wrap.append(button);
        shadow.append(style, wrap);
        document.documentElement.append(host);
      }

      function syncForUrl() {
        const currentUrl = window.location.href;
        if (currentUrl === lastObservedUrl) return;
        lastObservedUrl = currentUrl;
        if (currentTitle()) addButton();
        else removeButton();
      }

      runtime.onSettingsChange(addButton);
      addButton();
      globalThis.setInterval(syncForUrl, 500);
    },
  });

  if (typeof module !== "undefined" && module.exports) module.exports = site;
})();
