(function () {
  "use strict";

  // SceneSource: an "Open in Seerr" button next to every post title.
  // Release tags are stripped so Seerr is searched for the show or movie name.

  const core = globalThis.JustWatchAddToSeerrCore;
  const registry = globalThis.AddToSeerr;
  if (!core || !registry) return;

  function textOf(node) {
    return (node?.textContent || "").replace(/\s+/g, " ").trim();
  }

  function categoryHints(post) {
    let isTv = false;
    let isMovie = false;
    const links = post.querySelectorAll('a[rel~="category"], a[href*="/category/"]');
    for (const link of links) {
      const href = (link.getAttribute("href") || "").toLowerCase();
      const label = textOf(link).toLowerCase();
      if (/\/category\/tv(?:\/|$|\?)/.test(href) || label === "tv") isTv = true;
      if (/\/category\/(?:films|movies)(?:\/|$|\?)/.test(href) || label === "movies" || label === "films") isMovie = true;
    }
    return { isTv, isMovie };
  }

  const site = registry.definePostSite({
    id: "scnsrc",
    label: "SceneSource",
    hostnames: ["scnsrc.me"],
    settingKey: "showSceneSourceButtons",
    defaultEnabled: true,
    options: {
      controlId: "show-scnsrc-buttons",
      statusId: "scnsrc-status",
      label: "Show Open in Seerr buttons next to SceneSource posts",
      description: "Adds an Open in Seerr button beside every post on scnsrc.me. Release tags are removed before searching, so “The Gilded Age S04E01 Ring the Bells 1080p AMZN WEB-DL…” searches Seerr for “The Gilded Age”.",
      savedMessage: "SceneSource button setting saved.",
    },
    popup: {
      titleLabel: "Current SceneSource post",
      pageHint: "Open a SceneSource post to use this popup.",
      listHint: "Use the Open in Seerr button next to a post on this page.",
    },
    postSelectors: [".post"],
    fallbackSelectors: [".entry-title", "article"],
    excludeSelector: ".sidebar, #sidebar, #comments, .comments, .comment, nav, header, footer",
    titleSelectors: [
      'h2 a[rel~="bookmark"]',
      "h2 a[href]",
      'h1 a[rel~="bookmark"]',
      "h1 a[href]",
      'h3 a[rel~="bookmark"]',
      "h2",
      "h1",
      ".entry-title",
    ],
    parseTitle(rawTitle, post) {
      return core.parseSceneSourceTitle(rawTitle, categoryHints(post));
    },
  });

  if (typeof module !== "undefined" && module.exports) module.exports = site;
})();
