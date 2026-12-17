// Injects one <style> built from the saved settings and keeps it in sync.
(function () {
  'use strict';
  const { DEFAULTS, buildCss } = globalThis.YTC;

  const style = document.createElement('style');
  style.id = 'youtube-customizer';
  (document.head || document.documentElement).appendChild(style);

  let hideShorts = false;

  function apply(settings) {
    style.textContent = buildCss(settings);
    hideShorts = settings.hideShorts === true;
    if (hideShorts) tagShortsChips();
  }

  // The search "Shorts" filter chip has no attribute to select it by, so tag it by its text.
  // shortcut: English label only, extend the label list if other UI languages matter.
  function tagShortsChips() {
    for (const chip of document.querySelectorAll('yt-chip-cloud-chip-renderer:not([data-ytc-shorts-chip])')) {
      if (chip.textContent.trim() === 'Shorts') chip.setAttribute('data-ytc-shorts-chip', '');
    }
  }

  new MutationObserver(() => {
    if (hideShorts) tagShortsChips();
  }).observe(document.documentElement, { childList: true, subtree: true });

  chrome.storage.sync.get(DEFAULTS, apply);
  chrome.storage.onChanged.addListener((_changes, area) => {
    if (area === 'sync') chrome.storage.sync.get(DEFAULTS, apply);
  });
})();
