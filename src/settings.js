// Shared by the content script, the options page and the Node tests.
(function (root) {
  'use strict';

  const THEMES = ['default', 'black', 'dim', 'midnight'];
  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4];
  // YouTube's quality names, highest first.
  const QUALITIES = ['hd2160', 'hd1440', 'hd1080', 'hd720', 'large', 'medium', 'small', 'tiny'];

  // kind: int = 0 (YouTube default) or 1..max, bool, enum, range = clamped number, color = #rrggbb
  const SCHEMA = {
    videosPerRow: { kind: 'int', max: 6 },
    channelVideosPerRow: { kind: 'int', max: 8 },
    shortsPerRow: { kind: 'int', max: 6 },
    channelShortsPerRow: { kind: 'int', max: 8 },
    hideShorts: { kind: 'bool' },
    shortsAsVideos: { kind: 'bool' },
    hideReleases: { kind: 'bool' },
    hideChat: { kind: 'bool' },
    hideComments: { kind: 'bool' },
    hideEndScreens: { kind: 'bool' },
    hideRelated: { kind: 'bool' },
    hideHomeChips: { kind: 'bool' },
    cinemaMode: { kind: 'bool' },
    widePlayer: { kind: 'bool' },
    theme: { kind: 'enum', values: THEMES, default: 'default' },
    accentEnabled: { kind: 'bool' },
    accentColor: { kind: 'color', default: '#ff0033' },
    brightness: { kind: 'range', min: 0, max: 200, default: 100 },
    contrast: { kind: 'range', min: 0, max: 200, default: 100 },
    saturation: { kind: 'range', min: 0, max: 200, default: 100 },
    defaultSpeed: { kind: 'enum', values: [0, ...SPEEDS], default: 0 }, // 0 = leave as is
    defaultQuality: { kind: 'enum', values: ['auto', ...QUALITIES], default: 'auto' },
    disableAutoplay: { kind: 'bool' },
    volumeBoost: { kind: 'range', min: 1, max: 10, default: 1 }, // gain multiplier, 1 = off
    shortcuts: { kind: 'bool', default: true },
  };

  const DEFAULT_BY_KIND = { int: 0, bool: false };
  const DEFAULTS = Object.freeze(Object.fromEntries(
    Object.entries(SCHEMA).map(([key, f]) => [key, 'default' in f ? f.default : DEFAULT_BY_KIND[f.kind]]),
  ));

  const LIMITS = Object.freeze(Object.fromEntries(
    Object.entries(SCHEMA).filter(([, f]) => f.kind === 'int').map(([key, f]) => [key, f.max]),
  ));

  function normalizeField(f, value, fallback) {
    switch (f.kind) {
      case 'int': {
        const n = Math.trunc(Number(value));
        return Number.isFinite(n) && n >= 1 ? Math.min(n, f.max) : 0;
      }
      case 'bool':
        return typeof value === 'boolean' ? value : fallback;
      case 'enum': {
        const match = f.values.find((v) => String(v) === String(value));
        return match === undefined ? fallback : match;
      }
      case 'range': {
        const n = Math.round(Number(value));
        return value !== '' && value !== null && Number.isFinite(n) ? Math.min(f.max, Math.max(f.min, n)) : fallback;
      }
      case 'color':
        return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : fallback;
      default:
        return fallback;
    }
  }

  function normalize(raw) {
    const out = { ...DEFAULTS };
    if (!raw || typeof raw !== 'object') return out;
    for (const [key, f] of Object.entries(SCHEMA)) out[key] = normalizeField(f, raw[key], DEFAULTS[key]);
    return out;
  }

  const NOT_CHANNEL = 'ytd-browse:not([page-subtype="channels"])';
  const CHANNEL = 'ytd-browse[page-subtype="channels"]';

  const SHORTS_SELECTORS = [
    // home / subscriptions shelves
    'ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])',
    'ytd-rich-shelf-renderer[is-shorts]',
    // search, watch sidebar, history shelves
    'ytd-reel-shelf-renderer',
    'grid-shelf-view-model:has(a[href^="/shorts/"])',
    // single shorts mixed into feeds and lists
    'ytd-rich-item-renderer:has(a[href^="/shorts/"])',
    'ytd-video-renderer:has(a[href^="/shorts/"])',
    'ytd-grid-video-renderer:has(a[href^="/shorts/"])',
    'ytd-compact-video-renderer:has(a[href^="/shorts/"])',
    'yt-lockup-view-model:has(a[href^="/shorts/"])',
    'ytm-shorts-lockup-view-model',
    'ytm-shorts-lockup-view-model-v2',
    // navigation: sidebar entry, mini sidebar entry, channel tab
    'ytd-guide-entry-renderer:has(a[title="Shorts"])',
    'ytd-mini-guide-entry-renderer[aria-label="Shorts"]',
    'yt-tab-shape[tab-title="Shorts"]',
    // search filter chip, tagged by content.js (it has no stable attribute)
    '[data-ytc-shorts-chip]',
  ];

  // shortcut: matches the English tab title only, switch to a JS tab lookup if other UI languages matter.
  const RELEASES_SELECTORS = ['yt-tab-shape[tab-title="Releases"]'];

  const CHAT_SELECTORS = ['#chat-container', 'ytd-live-chat-frame'];

  const COMMENTS_SELECTORS = [
    'ytd-comments#comments',
    'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"]',
  ];

  const END_SCREEN_SELECTORS = [
    '.ytp-ce-element',
    '.ytp-ce-covering-overlay',
    '.ytp-endscreen-content',
    '.ytp-cards-teaser',
    '.ytp-cards-button',
    '.iv-branding',
  ];

  const RELATED_SELECTORS = ['ytd-watch-flexy #related'];

  const HOME_CHIPS_SELECTORS = [
    'ytd-browse[page-subtype="home"] ytd-feed-filter-chip-bar-renderer',
    'ytd-browse[page-subtype="home"] #chips-wrapper',
  ];

  // Dark-theme palette swaps, keyed by YouTube's own dark colours.
  const THEME_PALETTES = {
    black: { '#0f0f0f': '#000000', '#181818': '#080808', '#1f1f1f': '#0e0e0e', '#212121': '#121212', '#272727': '#1a1a1a', '#282828': '#1c1c1c' },
    dim: { '#0f0f0f': '#15202b', '#181818': '#192734', '#1f1f1f': '#1e2c3a', '#212121': '#22303c', '#272727': '#2a3a48', '#282828': '#2c3d4b' },
    midnight: { '#0f0f0f': '#0b1020', '#181818': '#10172b', '#1f1f1f': '#151d36', '#212121': '#18213b', '#272727': '#1e2846', '#282828': '#1f2a49' },
  };

  function hide(selectors) {
    return selectors.join(',\n') + ' { display: none !important; }';
  }

  function perRow(scope, videos, shorts) {
    const decls = [];
    if (videos) decls.push(`--ytd-rich-grid-items-per-row: ${videos} !important;`);
    if (shorts) decls.push(`--ytd-rich-grid-slim-items-per-row: ${shorts} !important;`);
    if (!decls.length) return '';
    const rules = [`${scope} ytd-rich-grid-renderer { ${decls.join(' ')} }`];
    // Shorts shelves size items from their own inline items-per-row and render a fixed
    // number of items, so set the shelf's value and drop the ones that would wrap.
    if (shorts) {
      rules.push(`${scope} ytd-rich-shelf-renderer[is-shorts] { --ytd-rich-grid-items-per-row: ${shorts} !important; --ytd-rich-grid-slim-items-per-row: ${shorts} !important; }`);
      rules.push(`${scope} ytd-rich-shelf-renderer[is-shorts] #contents > ytd-rich-item-renderer:nth-child(n+${shorts + 1}) { display: none !important; }`);
    }
    return rules.join('\n');
  }

  function cinemaCss() {
    // Dim the page around the player while a video plays; the shadow sits on #ytd-player
    // because #movie_player clips its own overflow.
    const scope = 'ytd-watch-flexy:not([fullscreen])';
    return [
      `${scope} #ytd-player:has(#movie_player.playing-mode) { box-shadow: 0 0 0 100vmax rgba(0, 0, 0, 0.9) !important; }`,
      `${scope} #player-container-outer, ${scope} #player-full-bleed-container { position: relative; z-index: 2100 !important; }`,
    ].join('\n');
  }

  function widePlayerCss() {
    // Theater mode fills the window height instead of leaving a gap below the player.
    return 'ytd-watch-flexy[theater] #full-bleed-container { height: calc(100vh - var(--ytd-masthead-height, 56px)) !important; max-height: none !important; }';
  }

  function filterCss(s) {
    if (s.brightness === 100 && s.contrast === 100 && s.saturation === 100) return '';
    return `#movie_player video { filter: brightness(${s.brightness}%) contrast(${s.contrast}%) saturate(${s.saturation}%) !important; }`;
  }

  function accentCss(color) {
    return `.ytp-play-progress, .ytp-swatch-background-color, .ytp-scrubber-button { background: ${color} !important; }`;
  }

  function buildCss(raw) {
    const s = normalize(raw);
    const parts = [
      perRow(NOT_CHANNEL, s.videosPerRow, s.shortsPerRow),
      perRow(CHANNEL, s.channelVideosPerRow, s.channelShortsPerRow),
    ];
    if (s.hideShorts) parts.push(hide(SHORTS_SELECTORS));
    if (s.hideReleases) parts.push(hide(RELEASES_SELECTORS));
    if (s.hideChat) parts.push(hide(CHAT_SELECTORS));
    if (s.hideComments) parts.push(hide(COMMENTS_SELECTORS));
    if (s.hideEndScreens) parts.push(hide(END_SCREEN_SELECTORS));
    if (s.hideRelated) parts.push(hide(RELATED_SELECTORS));
    if (s.hideHomeChips) parts.push(hide(HOME_CHIPS_SELECTORS));
    if (s.cinemaMode) parts.push(cinemaCss());
    if (s.widePlayer) parts.push(widePlayerCss());
    if (s.accentEnabled) parts.push(accentCss(s.accentColor));
    parts.push(filterCss(s));
    return parts.filter(Boolean).join('\n\n');
  }

  // YouTube's colour tokens have hashed names that change between builds, so the content
  // script reads the [dark] declarations from the page and this swaps them by value.
  function themeCss(theme, decls) {
    const palette = THEME_PALETTES[theme];
    if (!palette) return '';
    const out = new Map();
    for (const [prop, value] of decls) {
      const next = palette[String(value).trim().toLowerCase()];
      if (next && prop.startsWith('--')) out.set(prop, next);
    }
    if (!out.size) return '';
    const body = [...out].map(([prop, value]) => `${prop}: ${value} !important;`).join(' ');
    return `[dark], html[dark] { ${body} }`;
  }

  // "/shorts/<id>" -> "/watch?v=<id>", or null for any other path.
  function shortsWatchUrl(pathname) {
    const m = /^\/shorts\/([\w-]+)/.exec(pathname);
    return m ? `/watch?v=${m[1]}` : null;
  }

  // The wanted quality if offered, else the best one below it, else the lowest offered.
  // null means leave YouTube's choice alone.
  function pickQuality(available, wanted) {
    const want = QUALITIES.indexOf(wanted);
    if (want < 0) return null;
    const offered = QUALITIES.filter((q) => available.includes(q));
    if (!offered.length) return null;
    return offered.find((q) => QUALITIES.indexOf(q) >= want) || offered[offered.length - 1];
  }

  // One 0.25x step up or down from the current rate, snapped to the 0.25 grid, within 0.25x..16x.
  function stepSpeed(rate, direction) {
    const snapped = Math.round(rate / 0.25) * 0.25;
    return Math.min(16, Math.max(0.25, snapped + direction * 0.25));
  }

  const api = {
    DEFAULTS, LIMITS, SCHEMA, THEMES, QUALITIES,
    normalize, buildCss, themeCss, shortsWatchUrl, pickQuality, stepSpeed,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.YTC = api;
})(globalThis);
