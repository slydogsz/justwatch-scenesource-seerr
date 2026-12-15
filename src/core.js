(function (root) {
  "use strict";

  const MOVIE_ROUTES = new Set(["movie", "film", "filme", "filmes", "pelicula", "película", "peliculas", "películas"]);
  const TV_ROUTES = new Set(["tv-show", "serie", "serie-tv", "série", "série-tv", "series", "series-tv", "séries", "serien"]);
  const SEASON_ROUTE = /^(?:season|saison|temporada|staffel|stagione)-\d+$/i;

  function decodePathSegment(segment) {
    try {
      return decodeURIComponent(segment).toLowerCase();
    } catch {
      return segment.toLowerCase();
    }
  }

  function titleRoute(pageUrl) {
    try {
      const url = new URL(pageUrl);
      if (url.protocol !== "https:") return null;
      const isJustWatch = url.hostname === "justwatch.com" || url.hostname.endsWith(".justwatch.com");
      if (!isJustWatch) return null;

      const segments = url.pathname.split("/").filter(Boolean);
      const typeIndex = segments.findIndex((segment) => {
        const route = decodePathSegment(segment);
        return MOVIE_ROUTES.has(route) || TV_ROUTES.has(route);
      });
      if (typeIndex < 0) return null;

      const route = decodePathSegment(segments[typeIndex]);
      const type = MOVIE_ROUTES.has(route) ? "movie" : "tv";
      const titlePath = segments.slice(typeIndex + 1);
      const isSeason = type === "tv" && titlePath.length === 2 && SEASON_ROUTE.test(decodePathSegment(titlePath[1]));
      if (titlePath.length !== 1 && !isSeason) return null;

      return { type, slug: titlePath[0], isSeason };
    } catch {
      return null;
    }
  }

  function isTitlePage(pageUrl) {
    return Boolean(titleRoute(pageUrl));
  }

  function cleanHeading(heading, isSeason) {
    let title = String(heading || "").replace(/\s+/g, " ").trim();
    if (!title) return "";

    title = title.replace(/\s*[（(]\s*(?:18|19|20|21)\d{2}\s*[）)]\s*$/, "");
    if (isSeason) {
      title = title.replace(/\s*(?:[-:–]\s*)?(?:season|saison|temporada|staffel|stagione)\s+\d+\s*$/i, "");
    }
    return title.replace(/\s+:\s*/g, ": ").trim();
  }

  function cleanDocumentTitle(pageTitle, isSeason) {
    const original = String(pageTitle || "").replace(/\s+/g, " ").trim();
    if (!original || /^assistir\b/i.test(original)) return "";

    let title = original
      .replace(/\s*[|–-]\s*JustWatch.*$/i, "")
      .replace(/\s*[-|–]\s*(?:movie|tv\s*show)\s*:\s*.*$/i, "")
      .replace(/\s*[-|–]\s*(?:watch|stream(?:ing)?|rent|buy)\b.*$/i, "")
      .replace(/\s+(?:en\s+)?streaming\s*$/i, "")
      .replace(/\s*[-|–]\s*(?:ver\s+(?:la\s+)?(?:serie|série|pel[ií]cula|film)|ver\s+(?:séries?|filmes?))\b.*$/i, "")
      .replace(/^regarder\s+(?:la\s+)?(?:s[ée]rie|film)\s+/i, "")
      .replace(/\s*[-|–]\s*stream\s*:\s*.*$/i, "")
      .replace(/\s+online\s*$/i, "")
      .trim();

    if (isSeason) {
      title = title.replace(/\s*[:–-]?\s+(?:season|saison|temporada|staffel|stagione)\s+\d+.*$/i, "");
    }

    return title.replace(/\s+:\s*/g, ": ").trim();
  }

  function titleFromSlug(slug) {
    try {
      return decodeURIComponent(slug)
        .replace(/[-_]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\b\w/g, (character) => character.toUpperCase());
    } catch {
      return "";
    }
  }

  function titleFromPage(pageUrl, pageTitle, headingTitle) {
    const route = titleRoute(pageUrl);
    if (!route) return "";

    const heading = cleanHeading(headingTitle, route.isSeason);
    if (heading) return heading;

    const cleanTitle = cleanDocumentTitle(pageTitle, route.isSeason);
    if (cleanTitle) return cleanTitle;

    return titleFromSlug(route.slug);
  }

  // Without a scheme, guess http for addresses that usually lack a TLS certificate
  // (explicit non-443 port, localhost, IPs, single-label or LAN names) and https otherwise.
  function withScheme(value) {
    if (!value || /^[a-z][a-z\d+.-]*:\/\//i.test(value)) return value;
    const hostPort = value.split(/[/?#]/)[0].toLowerCase();
    const match = hostPort.match(/^(\[[^\]]*\]|[^:]*)(?::(\d+))?$/);
    if (!match) return `https://${value}`;
    const [, host, port] = match;
    const isLocalHost = host === "localhost"
      || host.startsWith("[")
      || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)
      || !host.includes(".")
      || /\.(?:local|lan|home|internal)$/.test(host);
    const scheme = (port && port !== "443") || isLocalHost ? "http" : "https";
    return `${scheme}://${value}`;
  }

  function parseSeerrUrl(value) {
    let url;
    try {
      url = new URL(withScheme(String(value || "").trim()));
    } catch {
      throw new Error("Enter a valid Seerr URL.");
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("Seerr URL must use HTTP or HTTPS.");
    }
    return url;
  }

  function normalizeSeerrBaseUrl(value) {
    const url = parseSeerrUrl(value);
    url.pathname = `${url.pathname.replace(/\/+$/, "")}/`;
    url.search = "";
    url.hash = "";
    return url.toString();
  }

  // Combines the separate address and port fields. The port goes in before the
  // scheme is guessed, so "192.168.1.10" + 5055 becomes http://192.168.1.10:5055/.
  function composeSeerrUrl(address, port) {
    const value = String(address || "").trim();
    const portText = String(port || "").trim();
    if (!value) return "";
    if (!portText) return normalizeSeerrBaseUrl(value);
    if (!/^\d{1,5}$/.test(portText) || Number(portText) < 1 || Number(portText) > 65535) {
      throw new Error("Port must be a number from 1 to 65535.");
    }
    const [, scheme = "", host, rest] = value.match(/^([a-z][a-z\d+.-]*:\/\/)?([^/?#]*)(.*)$/i);
    return normalizeSeerrBaseUrl(`${scheme}${host.replace(/:\d*$/, "")}:${portText}${rest}`);
  }

  function buildSeerrSearchUrl(baseUrl, title) {
    if (!String(title || "").trim()) throw new Error("A title is required.");

    const base = parseSeerrUrl(baseUrl);
    base.pathname = `${base.pathname.replace(/\/+$/, "")}/search`;
    base.search = "";
    base.hash = "";
    base.searchParams.set("query", String(title).trim());
    return base.toString();
  }

  const DEFAULT_SEERR_BASE_URL = "";

  function resolveSeerrBaseUrl(savedValue) {
    if (savedValue === undefined || savedValue === null) return DEFAULT_SEERR_BASE_URL;
    return String(savedValue).trim();
  }

  const SCENE_SOURCE_TV_PATTERNS = [
    {
      regex: /(?:^|[\s._-])S(\d{1,2})(?:[._\s-]?E(\d{1,3})(?:[._\s-]?(?:E|-)?\d{1,3})?)?(?=$|[\s._-])/i,
      read(match) {
        const season = Number(match[1]);
        const episode = match[2] ? Number(match[2]) : null;
        return { season, episode };
      },
    },
    {
      regex: /(?:^|[\s._-])(\d{1,2})x(\d{2,3})(?=$|[\s._-])/i,
      read(match) {
        return { season: Number(match[1]), episode: Number(match[2]) };
      },
    },
    {
      regex: /(?:^|[\s._-])season[\s._-]?(\d{1,2})(?=$|[\s._-])/i,
      read(match) {
        return { season: Number(match[1]), episode: null };
      },
    },
  ];

  const SCENE_SOURCE_RELEASE_TAG = /(?:^|\s)(?:2160p|1080p|1080i|720p|576p|480p|540p|4k|uhd|hdr(?:10)?\+?|hdr10plus|dv|dovi|web-?dl|web-?rip|webrip|web(?=\s+(?:h[.\s]?26[45]|x26[45]|hevc|avc|av1)\b)|blu-?ray|bdrip|brrip|bdremux|remux|dvdrip|dvdscr|hdrip|hdtv|hdcam|camrip|cam|hdts|telesync|ts|tc|r5|amzn|nf|netflix|dsnp|hulu|hmax|atvp|pcok|itunes|ddp\d+(?:[.\s]\d+)?|dd\+?\d+(?:[.\s]\d+)?|aac\d*(?:[.\s]\d+)?|ac3|eac3|dts(?:-?hd)?|truehd|atmos|flac|mp3|x264|x265|h[.\s]?264|h[.\s]?265|hevc|xvid|divx|10bit|8bit|repack\d?|rerip|proper|internal|limited|extended|unrated|imax|dual|multisub)\b/gi;

  function cleanSceneSourceName(value) {
    let name = String(value || "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
    name = name.replace(/\s*[\(\[\{]\s*(?:18|19|20|21)\d{2}\s*[\)\]\}]\s*$/, "").trim();
    return name.replace(/[\s\-–—:,;|]+$/g, "").trim();
  }

  function yearFromSceneSourceName(name) {
    const match = /(?:^|[\s(\[])((?:18|19|20|21)\d{2})[)\]]?\s*$/.exec(String(name || ""));
    return match ? Number(match[1]) : null;
  }

  // Seerr finds nothing when the release year is part of the search text, so cut the
  // last year and anything after it. A name that is only a year ("1923") is kept, and so
  // is a year too far ahead to be a release year ("Blade Runner 2049").
  function withoutReleaseYear(name) {
    const latest = new Date().getFullYear() + 1;
    const years = [...name.matchAll(/\s[(\[]?((?:19|20)\d\d)[)\]]?(?=\s|$)/g)]
      .filter((match) => Number(match[1]) <= latest);
    const last = years[years.length - 1];
    return (last && cleanSceneSourceName(name.slice(0, last.index))) || name;
  }

  // Turns a SceneSource release title ("The Gilded Age S04E01 Ring the Bells 1080p AMZN
  // WEB-DL DDP5.1 Atmos H.264-FLUX") into something Seerr's search can match ("The Gilded Age").
  function parseSceneSourceTitle(rawTitle, options = {}) {
    const original = String(rawTitle || "").replace(/\s+/g, " ").trim();
    const result = { query: "", mediaType: null, season: null, episode: null, yearHint: null, matched: false };
    if (!original) return result;

    let title = original;
    const dotCount = (title.match(/\./g) || []).length;
    const spaceCount = (title.match(/\s/g) || []).length;
    if (dotCount >= 2 && dotCount > spaceCount * 2) title = title.replace(/\./g, " ");

    let tvMatch = null;
    for (const pattern of SCENE_SOURCE_TV_PATTERNS) {
      pattern.regex.lastIndex = 0;
      const match = pattern.regex.exec(title);
      if (!match) continue;
      if (!tvMatch || match.index < tvMatch.index) {
        tvMatch = { index: match.index, ...pattern.read(match) };
      }
    }

    let name = "";
    let rawName = "";
    if (tvMatch) {
      rawName = title.slice(0, tvMatch.index).trim();
      name = cleanSceneSourceName(rawName);
      if (name) {
        result.mediaType = "tv";
        result.season = tvMatch.season;
        result.episode = tvMatch.episode;
        result.matched = true;
      }
    }

    let sawReleaseTag = false;
    if (!name) {
      SCENE_SOURCE_RELEASE_TAG.lastIndex = 0;
      let match;
      while ((match = SCENE_SOURCE_RELEASE_TAG.exec(title))) {
        if (match.index === 0) continue;
        const rawCandidate = title.slice(0, match.index).trim();
        const candidate = cleanSceneSourceName(rawCandidate);
        if (candidate) {
          name = candidate;
          rawName = rawCandidate;
          sawReleaseTag = true;
          result.matched = true;
          break;
        }
      }
      SCENE_SOURCE_RELEASE_TAG.lastIndex = 0;
    }

    if (!name) {
      rawName = title;
      name = cleanSceneSourceName(title) || original;
    }

    result.yearHint = yearFromSceneSourceName(rawName || name);
    result.query = withoutReleaseYear(cleanSceneSourceName(name) || original);

    if (!result.mediaType) {
      if (options.isTv) result.mediaType = "tv";
      else if (options.isMovie) result.mediaType = "movie";
      else if (sawReleaseTag) result.mediaType = "movie";
    }
    return result;
  }

  function sceneSourceSearchQuery(rawTitle, options) {
    return parseSceneSourceTitle(rawTitle, options).query;
  }

  const api = {
    isTitlePage,
    titleFromPage,
    normalizeSeerrBaseUrl,
    composeSeerrUrl,
    buildSeerrSearchUrl,
    resolveSeerrBaseUrl,
    defaultSeerrBaseUrl: DEFAULT_SEERR_BASE_URL,
    parseSceneSourceTitle,
    sceneSourceSearchQuery,
  };
  root.JustWatchAddToSeerrCore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
