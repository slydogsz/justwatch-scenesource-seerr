import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const core = require("../src/core.js");

test("resolveSeerrBaseUrl falls back to the configured default only when nothing is stored", () => {
  assert.equal(core.resolveSeerrBaseUrl(undefined), "");
  assert.equal(core.resolveSeerrBaseUrl(null), "");
  assert.equal(core.resolveSeerrBaseUrl(""), "");
  assert.equal(core.resolveSeerrBaseUrl("  http://seerr.example.com/  "), "http://seerr.example.com/");
});

test("Seerr search URLs build correctly", () => {
  assert.equal(core.normalizeSeerrBaseUrl("seerr.example.com"), "https://seerr.example.com/");
  assert.equal(core.normalizeSeerrBaseUrl("http://seerr.example.com/"), "http://seerr.example.com/");
  assert.equal(
    core.buildSeerrSearchUrl("https://seerr.example.com/", "The Gilded Age"),
    "https://seerr.example.com/search?query=The+Gilded+Age"
  );
  assert.equal(
    core.buildSeerrSearchUrl("http://seerr.example.com/seerr", "Resident Evil 2026"),
    "http://seerr.example.com/seerr/search?query=Resident+Evil+2026"
  );
  assert.throws(() => core.buildSeerrSearchUrl("https://seerr.example.com/", "   "));
});

test("existing JustWatch helpers keep working", () => {
  const url = "https://www.justwatch.com/us/tv-show/the-gilded-age";
  assert.equal(core.isTitlePage(url), true);
  assert.equal(core.titleFromPage(url, "The Gilded Age - where to watch", "The Gilded Age"), "The Gilded Age");
  assert.equal(
    core.titleFromPage(`${url}/season-1`, "The Gilded Age - Season 1 - where to watch", "The Gilded Age - Season 1"),
    "The Gilded Age"
  );
  assert.equal(core.titleFromPage("https://www.justwatch.com/us", "JustWatch", ""), "");
});

const tvCases = [
  ["The Gilded Age S04E01 Ring the Bells 1080p AMZN WEB-DL DDP5.1 Atmos H.264-FLUX", "The Gilded Age", 4, 1],
  ["It Welcome to Derry S00E13 A Story of Derry REPACK2 1080p AMZN WEB-DL DDP5.1 Atmos H.264-FLUX", "It Welcome to Derry", 0, 13],
  ["Dexter Resurrection S02E01 Risky Business 1080p AMZN WEB-DL DDP5.1 Atmos H.264-FLUX", "Dexter Resurrection", 2, 1],
  ["Tulsa King S04E03 Cease and Desist 1080p AMZN WEB-DL DDP5.1 H.264-NTb", "Tulsa King", 4, 3],
  ["MobLand S02E07 Ace of Spades REPACK 1080p AMZN WEB-DL DDP5.1 Atmos H.264-FLUX", "MobLand", 2, 7],
  ["Murdoch Mysteries S20E05 Missing Persons 1080p CBC WEB-DL DDP5 1 H 264-Kitsune", "Murdoch Mysteries", 20, 5],
  ["Maigret 2025 S02E03 Maigrets Revolver Part 1 1080p AMZN WEB-DL DDP5.1 H.264-playWEB", "Maigret", 2, 3],
  ["YAGA S01E03 A Good Boy 1080p AMZN WEB-DL DDP5.1 H.264-FLUX", "YAGA", 1, 3],
  ["Squid Game The Challenge S02 Part 1 1080p WEB h264-EDITH", "Squid Game The Challenge", 2, null],
  ["Talamasca The Secret Order S01E03 1080p WEB h264-ETHEL", "Talamasca The Secret Order", 1, 3],
  ["Robin Hood 2025 S01E02 A Heinous Devil 1080p AMZN WEB-DL DDP5.1 H264-FLUX", "Robin Hood", 1, 2],
  ["Mayor of Kingstown S04E02 Promises to Keep 1080p AMZN WEB-DL DDP5.1 H264-FLUX", "Mayor of Kingstown", 4, 2],
  ["IT Welcome to Derry S01E02 The Thing in the Dark 1080p AMZN WEB-DL DDP5.1 Atmos H264-FLUX", "IT Welcome to Derry", 1, 2],
  ["The Witcher S04 1080p NF WEB-DL DDP5.1 Atmos H.264-FLUX", "The Witcher", 4, null],
  ["Wipeout US 2021 S02E15 1080p WEBRip x264-BAE", "Wipeout US", 2, 15],
  ["NOVA S52E19 Operation Space Station High-Risk Build 1080p WEB h264-BAE", "NOVA", 52, 19],
  ["The Real Murders on Elm Street S02E06 1080p WEB h264-FREQUENCY", "The Real Murders on Elm Street", 2, 6],
  ["Breathless 2024 S02 1080p NF WEB-DL DUAL DDP5.1 Atmos H.264-FLUX", "Breathless", 2, null],
  ["Chicago PD S13E06 720p HDTV x264-SYNCOPY", "Chicago PD", 13, 6],
  ["Shifting Gears S02E06 720p HDTV x264-SYNCOPY", "Shifting Gears", 2, 6],
];

test("SceneSource TV release titles are reduced to searchable show names", () => {
  for (const [title, query, season, episode] of tvCases) {
    const parsed = core.parseSceneSourceTitle(title, { isTv: true });
    assert.equal(parsed.query, query, title);
    assert.equal(parsed.mediaType, "tv", title);
    assert.equal(parsed.season, season, title);
    assert.equal(parsed.episode, episode, title);
  }
});

const movieCases = [
  ["Resident Evil 2026 AMZN WEB H264-MUSiCANA", "Resident Evil", 2026],
  ["Resident Evil 2026 DV 2160p WEB H265-SLOT", "Resident Evil", 2026],
  ["Scorpion 2026 1080p AMZN WEB-DL H264-playWEB", "Scorpion", 2026],
  ["Beware Boiuna 2026 720p AMZN WEB-DL DDP5 1 H 264-CHORTLE", "Beware Boiuna", 2026],
  ["Downton Abbey The Grand Finale 2025 1080p BluRay H264-RiSEHD", "Downton Abbey The Grand Finale", 2025],
];

test("SceneSource movie release titles drop the year and release tags", () => {
  for (const [title, query, year] of movieCases) {
    const parsed = core.parseSceneSourceTitle(title, { isMovie: true });
    assert.equal(parsed.query, query, title);
    assert.equal(parsed.mediaType, "movie", title);
    assert.equal(parsed.yearHint, year, title);
    assert.equal(parsed.season, null, title);
  }
});

test("dot-separated scene names are handled", () => {
  const tv = core.parseSceneSourceTitle("The.Gilded.Age.S04E01.Ring.the.Bells.1080p.AMZN.WEB-DL.DDP5.1.Atmos.H.264-FLUX");
  assert.equal(tv.query, "The Gilded Age");
  assert.equal(tv.mediaType, "tv");
  assert.equal(tv.season, 4);
  assert.equal(tv.episode, 1);

  const movie = core.parseSceneSourceTitle("Resident.Evil.2026.AMZN.WEB.H264-MUSiCANA");
  assert.equal(movie.query, "Resident Evil");
  assert.equal(movie.mediaType, "movie");

  const mixed = core.parseSceneSourceTitle("The.Gilded.Age.S04E01.Ring the Bells.1080p.AMZN.WEB-DL.DDP5.1.Atmos.H.264-FLUX");
  assert.equal(mixed.query, "The Gilded Age");
  assert.equal(mixed.mediaType, "tv");
  assert.equal(mixed.season, 4);
  assert.equal(mixed.episode, 1);
});

test("other episode and season formats are recognised", () => {
  const alt = core.parseSceneSourceTitle("Some.Show.1x02.Title.720p.HDTV.x264-GRP");
  assert.equal(alt.query, "Some Show");
  assert.equal(alt.mediaType, "tv");
  assert.equal(alt.season, 1);
  assert.equal(alt.episode, 2);

  const worded = core.parseSceneSourceTitle("Show Name Season 2 1080p WEB-DL H264-GRP");
  assert.equal(worded.query, "Show Name");
  assert.equal(worded.mediaType, "tv");
  assert.equal(worded.season, 2);
  assert.equal(worded.episode, null);

  const multiEpisode = core.parseSceneSourceTitle("Show Name S01E01E02 1080p WEB-DL H264-GRP");
  assert.equal(multiEpisode.query, "Show Name");
  assert.equal(multiEpisode.season, 1);
  assert.equal(multiEpisode.episode, 1);
});

test("titles that contain release-tag words are not truncated", () => {
  assert.equal(core.parseSceneSourceTitle("Charlotte's Web 2006 1080p BluRay x264-GRP").query, "Charlotte's Web");
  assert.equal(core.parseSceneSourceTitle("Charlotte's Web 2006 WEB H264-GRP").query, "Charlotte's Web");
  assert.equal(core.parseSceneSourceTitle("Cam 2018 1080p WEB-DL H264-GRP").query, "Cam");
  assert.equal(core.parseSceneSourceTitle("The Web 2024 WEB-DL H264-GRP").query, "The Web");
});

test("parenthesised years are used as a hint and removed from the query", () => {
  const tv = core.parseSceneSourceTitle("The Gilded Age (2025) S01E01 Ring the Bells 1080p WEB-DL H264-GRP");
  assert.equal(tv.query, "The Gilded Age");
  assert.equal(tv.yearHint, 2025);
  assert.equal(tv.mediaType, "tv");

  const movie = core.parseSceneSourceTitle("Movie Title (2024) 1080p WEB-DL H264-GRP");
  assert.equal(movie.query, "Movie Title");
  assert.equal(movie.yearHint, 2024);
  assert.equal(movie.mediaType, "movie");
});

test("punctuation inside show names survives and trailing separators are removed", () => {
  const swat = core.parseSceneSourceTitle("S.W.A.T. S01E02 1080p WEB h264-GRP");
  assert.equal(swat.query, "S.W.A.T.");
  assert.equal(swat.mediaType, "tv");
  assert.equal(swat.season, 1);
  assert.equal(swat.episode, 2);

  const dashed = core.parseSceneSourceTitle("Show Name - S01E02 Episode 1080p WEB-DL H264-GRP");
  assert.equal(dashed.query, "Show Name");
});

test("category hints break ties when the title has no release markers", () => {
  const tv = core.parseSceneSourceTitle("Some Documentary 2024 1080p WEB-DL H264-GRP", { isTv: true });
  assert.equal(tv.query, "Some Documentary");
  assert.equal(tv.mediaType, "tv");

  const movie = core.parseSceneSourceTitle("Some Documentary 2024 1080p WEB-DL H264-GRP", { isMovie: true });
  assert.equal(movie.mediaType, "movie");

  const plain = core.parseSceneSourceTitle("Random Site Update");
  assert.equal(plain.query, "Random Site Update");
  assert.equal(plain.mediaType, null);
  assert.equal(plain.matched, false);

  const tvWins = core.parseSceneSourceTitle("The Gilded Age S04E01 Ring the Bells 1080p WEB-DL H264-GRP", { isMovie: true });
  assert.equal(tvWins.mediaType, "tv");
});

test("empty and whitespace titles are handled", () => {
  assert.deepEqual(core.parseSceneSourceTitle(""), {
    query: "",
    mediaType: null,
    season: null,
    episode: null,
    yearHint: null,
    matched: false,
  });
  assert.equal(core.parseSceneSourceTitle("   ").query, "");
  assert.equal(core.sceneSourceSearchQuery("  The Gilded Age S04E01 Ring the Bells 1080p WEB-DL H264-GRP  "), "The Gilded Age");
});

test("address and port fields combine into one base URL", () => {
  assert.equal(core.composeSeerrUrl("192.168.1.10", "5055"), "http://192.168.1.10:5055/");
  assert.equal(core.composeSeerrUrl("seerr.example.com", ""), "https://seerr.example.com/");
  assert.equal(core.composeSeerrUrl("https://seerr.example.com/seerr", "8443"), "https://seerr.example.com:8443/seerr/");
  assert.equal(core.composeSeerrUrl("http://host:80", "5055"), "http://host:5055/");
  assert.equal(core.composeSeerrUrl("", "5055"), "");
  assert.throws(() => core.composeSeerrUrl("host", "99999"), /Port/);
  assert.throws(() => core.composeSeerrUrl("host", "abc"), /Port/);
});

test("the release year never reaches the search text", () => {
  const cases = [
    ["1917 2019 1080p BluRay x264-GRP", "1917"],
    ["1923 S01E01 1080p WEB h264-GRP", "1923"],
    ["Blade Runner 2049 2017 1080p BluRay x264-GRP", "Blade Runner 2049"],
    ["Blade Runner 2049 1080p BluRay x264-GRP", "Blade Runner 2049"],
    ["Movie Name 2026 GERMAN 1080p WEB h264-GRP", "Movie Name"],
    ["The Daily Show 2026 12 10 Guest Name 1080p WEB h264-GRP", "The Daily Show"],
  ];
  for (const [title, query] of cases) assert.equal(core.parseSceneSourceTitle(title).query, query, title);
});
