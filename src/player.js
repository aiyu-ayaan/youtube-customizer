// Runs in the page's own JS world (manifest "world": "MAIN") so it can call YouTube's player
// API on #movie_player. Settings arrive from content.js as a JSON string in a DOM event.
(function () {
  'use strict';
  const { pickQuality } = globalThis.YTC;

  let s = null;
  let appliedFor = ''; // video id the defaults were last applied to

  const player = () => document.getElementById('movie_player');
  const video = () => document.querySelector('#movie_player video');

  function setSpeed(rate) {
    const p = player();
    const v = video();
    if (!v) return;
    // The API keeps YouTube's own speed menu in sync; it accepts up to 4x.
    if (rate <= 4 && typeof p?.setPlaybackRate === 'function') p.setPlaybackRate(rate);
    v.playbackRate = rate;
  }

  function turnOffAutoplay() {
    document.querySelector('.ytp-autonav-toggle-button[aria-checked="true"]')?.closest('button')?.click();
  }

  function applyDefaults() {
    const p = player();
    if (!s || !p || typeof p.getVideoData !== 'function' || p.classList.contains('ad-showing')) return;
    const id = p.getVideoData()?.video_id;
    if (!id || id === appliedFor) return;
    const levels = p.getAvailableQualityLevels?.() || [];
    if (s.defaultQuality !== 'auto' && !levels.length) return; // not ready yet, try on the next event
    appliedFor = id;
    if (s.defaultSpeed) setSpeed(s.defaultSpeed);
    const quality = pickQuality(levels, s.defaultQuality);
    if (quality) p.setPlaybackQualityRange?.(quality, quality);
  }

  function onPlayerEvent() {
    applyDefaults();
    if (s?.disableAutoplay) turnOffAutoplay();
  }

  // Media events do not bubble, so listen in the capture phase.
  for (const type of ['loadeddata', 'playing']) document.addEventListener(type, onPlayerEvent, true);
  document.addEventListener('yt-navigate-finish', onPlayerEvent);

  document.addEventListener('ytc:settings', (e) => {
    let next;
    try {
      next = JSON.parse(e.detail);
    } catch {
      return;
    }
    // Re-apply only when a player default changed, so other edits keep the user's manual speed.
    if (!s || s.defaultSpeed !== next.defaultSpeed || s.defaultQuality !== next.defaultQuality) appliedFor = '';
    s = next;
    onPlayerEvent();
  });

  document.dispatchEvent(new CustomEvent('ytc:ready'));
})();
