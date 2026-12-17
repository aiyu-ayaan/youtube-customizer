const test = require('node:test');
const assert = require('node:assert/strict');
const { DEFAULTS, normalize, buildCss, themeCss } = require('../src/settings.js');

test('normalize: missing or junk input gives defaults', () => {
  assert.deepEqual(normalize(undefined), DEFAULTS);
  assert.deepEqual(normalize('x'), DEFAULTS);
  assert.deepEqual(normalize({ videosPerRow: 'abc', hideShorts: 'yes' }), DEFAULTS);
});

test('normalize: clamps per-row values to their limits', () => {
  const s = normalize({ videosPerRow: 9, channelVideosPerRow: 9, shortsPerRow: '3', channelShortsPerRow: -2 });
  assert.equal(s.videosPerRow, 8);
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

test('normalize: new field kinds fall back to defaults on junk', () => {
  const s = normalize({ theme: 'neon', accentColor: 'red', brightness: 'x', contrast: 500, saturation: -5, cinemaMode: 1 });
  assert.equal(s.theme, 'default');
  assert.equal(s.accentColor, '#ff0033');
  assert.equal(s.brightness, 100);
  assert.equal(s.contrast, 200);
  assert.equal(s.saturation, 0);
  assert.equal(s.cinemaMode, false);
  assert.equal(normalize({ accentColor: '#00AAFF' }).accentColor, '#00aaff');
  assert.equal(normalize({ theme: 'black' }).theme, 'black');
});

test('buildCss: player and appearance options', () => {
  assert.match(buildCss({ hideEndScreens: true }), /\.ytp-ce-element/);
  assert.match(buildCss({ hideRelated: true }), /ytd-watch-flexy #related/);
  assert.match(buildCss({ hideHomeChips: true }), /page-subtype="home"\] ytd-feed-filter-chip-bar-renderer/);
  assert.match(buildCss({ cinemaMode: true }), /box-shadow: 0 0 0 100vmax/);
  assert.match(buildCss({ widePlayer: true }), /\[theater\] #full-bleed-container/);
  assert.doesNotMatch(buildCss({ accentColor: '#123456' }), /#123456/);
  assert.match(buildCss({ accentEnabled: true, accentColor: '#123456' }), /background: #123456 !important/);
  assert.match(buildCss({ brightness: 120 }), /filter: brightness\(120%\) contrast\(100%\) saturate\(100%\)/);
});

test('themeCss: swaps known dark colours by value, ignores the rest', () => {
  const decls = [['--t1', '#0f0f0f'], ['--t2', ' #212121 '], ['--t3', '#ff0000'], ['color', '#0f0f0f']];
  const css = themeCss('black', decls);
  assert.equal(css, '[dark], html[dark] { --t1: #000000 !important; --t2: #121212 !important; }');
  assert.equal(themeCss('default', decls), '');
  assert.equal(themeCss('black', []), '');
});

test('shortsWatchUrl: maps Shorts paths to the watch page only', () => {
  const { shortsWatchUrl } = require('../src/settings.js');
  assert.equal(shortsWatchUrl('/shorts/B5mW5H3qmTY'), '/watch?v=B5mW5H3qmTY');
  assert.equal(shortsWatchUrl('/shorts/a-b_c/extra'), '/watch?v=a-b_c');
  assert.equal(shortsWatchUrl('/shorts/'), null);
  assert.equal(shortsWatchUrl('/watch'), null);
  assert.equal(shortsWatchUrl('/@x/shorts'), null);
});

test('normalize: player defaults accept option strings from the settings page', () => {
  const s = normalize({ defaultSpeed: '1.5', defaultQuality: 'hd1080', disableAutoplay: true });
  assert.equal(s.defaultSpeed, 1.5);
  assert.equal(s.defaultQuality, 'hd1080');
  assert.equal(s.disableAutoplay, true);
  assert.equal(normalize({ defaultSpeed: '1.6', defaultQuality: '4k' }).defaultSpeed, 0);
  assert.equal(normalize({ defaultQuality: '4k' }).defaultQuality, 'auto');
});

test('pickQuality: exact, next lower, lowest, or none', () => {
  const { pickQuality } = require('../src/player-helpers.js');
  const levels = ['hd1440', 'hd1080', 'large', 'medium', 'auto'];
  assert.equal(pickQuality(levels, 'hd1080'), 'hd1080');
  assert.equal(pickQuality(levels, 'hd2160'), 'hd1440');
  assert.equal(pickQuality(levels, 'hd720'), 'large');
  assert.equal(pickQuality(levels, 'tiny'), 'medium');
  assert.equal(pickQuality(levels, 'auto'), null);
  assert.equal(pickQuality(['auto'], 'hd1080'), null);
});

test('stepSpeed: 0.25 steps, snapped and clamped', () => {
  const { stepSpeed } = require('../src/player-helpers.js');
  assert.equal(stepSpeed(1, 1), 1.25);
  assert.equal(stepSpeed(1, -1), 0.75);
  assert.equal(stepSpeed(1.1, 1), 1.25);
  assert.equal(stepSpeed(0.25, -1), 0.25);
  assert.equal(stepSpeed(16, 1), 16);
});

test('normalize: volume boost and shortcuts', () => {
  assert.equal(normalize({}).shortcuts, true);
  assert.equal(normalize({ shortcuts: false }).shortcuts, false);
  assert.equal(normalize({ volumeBoost: '3' }).volumeBoost, 3);
  assert.equal(normalize({ volumeBoost: 50 }).volumeBoost, 10);
  assert.equal(normalize({ volumeBoost: 0 }).volumeBoost, 1);
});

test('player-helpers QUALITIES matches the settings schema', () => {
  const { QUALITIES } = require('../src/player-helpers.js');
  const { QUALITIES: fromSettings } = require('../src/settings.js');
  assert.deepEqual(QUALITIES, fromSettings);
});

test('manifest: no script file is listed for both worlds', () => {
  const manifest = require('../manifest.json');
  const seen = new Set();
  for (const entry of manifest.content_scripts) {
    for (const file of entry.js) {
      assert.ok(!seen.has(file), `${file} is injected by two entries; Chrome only runs it once`);
      seen.add(file);
    }
  }
});

test('manifest: every file it references exists', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const manifest = require('../manifest.json');
  const files = [
    ...Object.values(manifest.icons),
    ...Object.values(manifest.action.default_icon),
    manifest.action.default_popup,
    manifest.options_ui.page,
    ...manifest.content_scripts.flatMap((entry) => entry.js),
  ];
  for (const file of files) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', file)), `${file} is missing`);
  }
});
