(function (root) {
  "use strict";

  // Site adapters call registerSite() (or definePostSite()) when their script loads.
  // The content-script engine, the options page and the popup all read this registry,
  // so they never need to be edited when a site is added.

  const sites = [];

  function registerSite(site) {
    if (!site || !site.id) throw new Error("AddToSeerr: a site definition needs an id.");
    if (sites.some((existing) => existing.id === site.id)) throw new Error(`AddToSeerr: site "${site.id}" is already registered.`);
    sites.push(site);
    return site;
  }

  function getSite(id) {
    return sites.find((site) => site.id === id) || null;
  }

  function listSites() {
    return sites.slice();
  }

  // Matches example.com and any subdomain (www.example.com).
  function hostMatches(hostnames) {
    const hosts = (hostnames || []).map((host) => String(host).toLowerCase());
    return function matches(pageUrl) {
      try {
        const hostname = new URL(pageUrl).hostname.toLowerCase();
        return hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`));
      } catch {
        return false;
      }
    };
  }

  function textOf(node) {
    return (node?.textContent || "").replace(/\s+/g, " ").trim();
  }

  const DEFAULT_EXCLUDE_SELECTOR = ".sidebar, #sidebar, #comments, .comments, .comment, nav, header, footer";
  const DEFAULT_TITLE_SELECTORS = [
    'h2 a[rel~="bookmark"]',
    "h2 a[href]",
    'h1 a[rel~="bookmark"]',
    "h1 a[href]",
    'h3 a[rel~="bookmark"]',
    "h2",
    "h1",
    ".entry-title",
  ];

  function findTitleNode(container, selectors) {
    for (const selector of selectors) {
      const node = container.querySelector(selector);
      if (!node || !textOf(node)) continue;
      if (node.tagName === "A") {
        return { anchor: node, heading: node.closest("h1, h2, h3") || node.parentElement };
      }
      return { anchor: null, heading: node };
    }
    return null;
  }

  // Builds the standard "Open in Seerr button next to every post" site.
  // A site only has to describe where its posts are and how to turn a post title into
  // a Seerr search query; the engine does the rest.
  function definePostSite(definition) {
    const site = {
      excludeSelector: DEFAULT_EXCLUDE_SELECTOR,
      postSelectors: [".post"],
      fallbackSelectors: [".entry-title", "article"],
      titleSelectors: DEFAULT_TITLE_SELECTORS,
      ...definition,
    };
    if (!site.id) throw new Error("AddToSeerr: a site definition needs an id.");
    if (!site.label) site.label = site.id;
    if (!site.matches) site.matches = hostMatches(site.hostnames);
    if (typeof site.parseTitle !== "function") throw new Error(`AddToSeerr: site "${site.id}" needs a parseTitle(rawTitle, post) function.`);

    site.readPost = function readPost(container) {
      if (!container || !container.closest) return null;
      if (site.excludeSelector && container.closest(site.excludeSelector)) return null;
      const title = findTitleNode(container, site.titleSelectors);
      if (!title || !title.heading) return null;
      const rawTitle = textOf(title.anchor || title.heading);
      if (!rawTitle || rawTitle.length < 2) return null;
      const parsedTitle = site.parseTitle(rawTitle, container);
      const parsed = typeof parsedTitle === "string" ? { query: parsedTitle } : parsedTitle;
      if (!parsed || !parsed.query) return null;
      return { container, anchor: title.anchor, heading: title.heading, rawTitle, query: parsed.query, parsed, site };
    };

    site.collect = function collect(root = document) {
      const posts = [];
      const seen = new Set();
      const add = (container) => {
        const item = site.readPost(container);
        if (!item) return;
        const key = item.anchor || item.heading;
        if (seen.has(key)) return;
        seen.add(key);
        posts.push(item);
      };

      for (const selector of site.postSelectors || []) {
        for (const node of root.querySelectorAll(selector)) add(node);
      }
      if (posts.length === 0) {
        for (const selector of site.fallbackSelectors || []) {
          for (const node of root.querySelectorAll(selector)) {
            add(node.matches("article") ? node : node.closest("article") || node.parentElement);
          }
          if (posts.length > 0) break;
        }
      }
      return posts;
    };

    return registerSite(site);
  }

  const api = { registerSite, definePostSite, getSite, sites: listSites, hostMatches };
  root.AddToSeerr = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
