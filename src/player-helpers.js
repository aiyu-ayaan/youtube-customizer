// Pure helpers for player.js. Kept apart from settings.js because Chrome injects a file only
// once per page, so a file listed for both the isolated and the MAIN world never reaches MAIN.
(function (root) {
  'use strict';

  // YouTube's quality names, highest first. Must match QUALITIES in settings.js (tested).
  const QUALITIES = ['hd2160', 'hd1440', 'hd1080', 'hd720', 'large', 'medium', 'small', 'tiny'];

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

  const api = { QUALITIES, pickQuality, stepSpeed };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.YTCPlayer = api;
})(globalThis);
