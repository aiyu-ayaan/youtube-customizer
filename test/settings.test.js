const test = require('node:test');
const assert = require('node:assert/strict');
const { DEFAULTS, normalize, buildCss } = require('../src/settings.js');

test('normalize: missing or junk input gives defaults', () => {
  assert.deepEqual(normalize(undefined), DEFAULTS);
  assert.deepEqual(normalize('x'), DEFAULTS);
  assert.deepEqual(normalize({ videosPerRow: 'abc', hideShorts: 'yes' }), DEFAULTS);
});

test('normalize: clamps per-row values to their limits', () => {
  const s = normalize({ videosPerRow: 9, channelVideosPerRow: 9, shortsPerRow: '3', channelShortsPerRow: -2 });
  assert.equal(s.videosPerRow, 6);
  assert.equal(s.channelVideosPerRow, 8);
  assert.equal(s.shortsPerRow, 3);
  assert.equal(s.channelShortsPerRow, 0);
  assert.equal(normalize({ videosPerRow: 2.7 }).videosPerRow, 2);
});

test('buildCss: defaults produce no CSS', () => {
  assert.equal(buildCss(DEFAULTS), '');
});

test('buildCss: per-row values target channel and non-channel pages separately', () => {
  const css = buildCss({ videosPerRow: 3, channelVideosPerRow: 5, shortsPerRow: 4, channelShortsPerRow: 7 });
  assert.match(css, /:not\(\[page-subtype="channels"\]\) ytd-rich-grid-renderer \{ --ytd-rich-grid-items-per-row: 3 !important; --ytd-rich-grid-slim-items-per-row: 4 !important; \}/);
  assert.match(css, /\[page-subtype="channels"\] ytd-rich-grid-renderer \{ --ytd-rich-grid-items-per-row: 5 !important; --ytd-rich-grid-slim-items-per-row: 7 !important; \}/);
  assert.match(css, /:not\(\[page-subtype="channels"\]\) ytd-rich-shelf-renderer\[is-shorts\] \{ --ytd-rich-grid-items-per-row: 4 !important; --ytd-rich-grid-slim-items-per-row: 4/);
  assert.match(css, /ytd-rich-item-renderer:nth-child\(n\+5\) \{ display: none/);
});

test('buildCss: hide toggles add only their own rules', () => {
  const shorts = buildCss({ hideShorts: true });
  assert.match(shorts, /ytd-reel-shelf-renderer/);
  assert.match(shorts, /ytd-guide-entry-renderer:has\(a\[title="Shorts"\]\)/);
  assert.match(shorts, /yt-tab-shape\[tab-title="Shorts"\]/);
  assert.doesNotMatch(shorts, /ytd-comments/);
  assert.match(buildCss({ hideComments: true }), /ytd-comments#comments/);
  assert.match(buildCss({ hideChat: true }), /#chat-container/);
  assert.match(buildCss({ hideReleases: true }), /tab-title="Releases"/);
  for (const key of ['hideShorts', 'hideReleases', 'hideChat', 'hideComments']) {
    assert.match(buildCss({ [key]: true }), /\{ display: none !important; \}$/);
  }
});
