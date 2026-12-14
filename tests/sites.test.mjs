import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require("../src/core.js");
const registry = require("../src/registry.js");
const justwatch = require("../src/sites/justwatch.js");
const scnsrc = require("../src/sites/scnsrc.js");

test("every site definition carries the metadata the options page and popup need", () => {
  const ids = registry.sites().map((site) => site.id).sort();
  assert.deepEqual(ids, ["justwatch", "scnsrc"]);
  for (const site of registry.sites()) {
    assert.equal(typeof site.label, "string", `${site.id} needs a label`);
    assert.equal(typeof site.settingKey, "string", `${site.id} needs a settingKey`);
    assert.equal(typeof site.matches, "function", `${site.id} needs matches()`);
    assert.equal(site.options.label.length > 0, true, `${site.id} needs an options label`);
    assert.equal(typeof site.options.savedMessage, "string");
    assert.equal(typeof site.popup.pageHint, "string");
    assert.equal(typeof site.popup.titleLabel, "string");
    // Each site either renders its own UI (mount) or uses the standard post collector.
    assert.equal(Boolean(site.mount) !== Boolean(site.collect), true, `${site.id} must define exactly one of mount() or collect()`);
  }
  assert.equal(scnsrc.id, "scnsrc");
  assert.equal(scnsrc.settingKey, "showSceneSourceButtons");
  assert.equal(justwatch.settingKey, "showPageButton");
});

test("site matching follows the hostnames in each definition", () => {
  assert.equal(justwatch.matches("https://www.justwatch.com/us/tv-show/the-gilded-age"), true);
  assert.equal(justwatch.matches("https://justwatch.com/us/movie/dune"), true);
  assert.equal(justwatch.matches("http://www.justwatch.com/us"), false);
  assert.equal(justwatch.matches("https://example.com/us/tv-show/the-gilded-age"), false);

  assert.equal(scnsrc.matches("https://www.scnsrc.me/"), true);
  assert.equal(scnsrc.matches("http://scnsrc.me/category/tv/"), true);
  assert.equal(scnsrc.matches("https://scnsrc.me.example.com/"), false);
  assert.equal(scnsrc.matches("https://example.com/"), false);
});

test("hostMatches matches the apex and subdomains only", () => {
  const matches = registry.hostMatches(["example.com"]);
  assert.equal(matches("https://example.com/a"), true);
  assert.equal(matches("https://www.example.com/a"), true);
  assert.equal(matches("https://example.com.evil.net/a"), false);
  assert.equal(matches("https://notexample.com/a"), false);
  assert.equal(matches("not a url"), false);
});

test("SceneSource collects post items from post containers", () => {
  const heading = { tagName: "H2", textContent: "The Gilded Age S04E01 Ring the Bells 1080p AMZN WEB-DL DDP5.1 Atmos H.264-FLUX" };
  const post = {
    closest: () => null,
    querySelector: () => heading,
    querySelectorAll: () => [],
  };
  const item = scnsrc.readPost(post);
  assert.equal(item.query, "The Gilded Age");
  assert.equal(item.rawTitle, heading.textContent);
  assert.equal(item.parsed.mediaType, "tv");
  assert.equal(item.parsed.season, 4);
  assert.equal(item.parsed.episode, 1);
  assert.equal(item.heading, heading);
});

test("SceneSource skips sidebars, comments and posts without a title", () => {
  const comment = {
    closest: (selector) => (selector.includes("#comments") ? {} : null),
    querySelector: () => ({ tagName: "H2", textContent: "The Gilded Age S04E01" }),
  };
  assert.equal(scnsrc.readPost(comment), null);
  const empty = {
    closest: () => null,
    querySelector: () => ({ tagName: "H2", textContent: "   " }),
  };
  assert.equal(scnsrc.readPost(empty), null);
});

test("definePostSite rejects incomplete or duplicate definitions", () => {
  assert.throws(() => registry.definePostSite({ parseTitle: () => "x" }), /needs an id/);
  assert.throws(() => registry.definePostSite({ id: "no-parse-title" }), /parseTitle/);
  assert.throws(() => registry.definePostSite({ id: "scnsrc", parseTitle: () => "x" }), /already registered/);
});

test("definePostSite fills in WordPress defaults for new sites", () => {
  const site = registry.definePostSite({
    id: "example",
    label: "Example",
    hostnames: ["example.com"],
    settingKey: "showExampleButtons",
    parseTitle(rawTitle) {
      return rawTitle.replace(/\s+1080p.*$/i, "");
    },
  });
  assert.equal(site.matches("https://www.example.com/post/1"), true);
  assert.equal(site.matches("https://other.test/"), false);
  assert.deepEqual(site.postSelectors, [".post"]);
  assert.deepEqual(site.fallbackSelectors, [".entry-title", "article"]);
  assert.ok(site.titleSelectors.includes('h2 a[rel~="bookmark"]'));
  assert.equal(typeof site.collect, "function");

  const heading = { tagName: "H2", textContent: "Some Show S01E02 1080p WEB-DL" };
  const post = { closest: () => null, querySelector: () => heading };
  const item = site.readPost(post);
  assert.equal(item.query, "Some Show S01E02");
  assert.equal(item.heading, heading);
  assert.equal(item.parsed.query, "Some Show S01E02");
});
