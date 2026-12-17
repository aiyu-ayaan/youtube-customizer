// Shared by the content script, the options page and the Node tests.
(function (root) {
  'use strict';

  // 0 means "keep YouTube's own layout".
  const DEFAULTS = Object.freeze({
    videosPerRow: 0,
    channelVideosPerRow: 0,
    shortsPerRow: 0,
    channelShortsPerRow: 0,
    hideShorts: false,
    hideReleases: false,
    hideChat: false,
    hideComments: false,
  });

  const LIMITS = Object.freeze({
    videosPerRow: 6,
    channelVideosPerRow: 8,
    shortsPerRow: 6,
    channelShortsPerRow: 8,
  });

  function normalize(raw) {
    const out = { ...DEFAULTS };
    if (!raw || typeof raw !== 'object') return out;
    for (const key of Object.keys(LIMITS)) {
      const n = Math.trunc(Number(raw[key]));
      out[key] = Number.isFinite(n) && n >= 1 ? Math.min(n, LIMITS[key]) : 0;
    }
    for (const key of ['hideShorts', 'hideReleases', 'hideChat', 'hideComments']) {
      out[key] = raw[key] === true;
    }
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
    return parts.filter(Boolean).join('\n\n');
  }

  const api = { DEFAULTS, LIMITS, normalize, buildCss };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.YTC = api;
})(globalThis);
