// Injects one <style> built from the saved settings and keeps it in sync.
(function () {
  'use strict';
  const { DEFAULTS, normalize, buildCss, themeCss } = globalThis.YTC;

  const style = document.createElement('style');
  style.id = 'youtube-customizer';
  (document.head || document.documentElement).appendChild(style);

  let settings = normalize(DEFAULTS);
  let darkDecls = [];
  let scannedSheets = -1;

  // Custom properties declared for YouTube's dark theme, read from the page's own stylesheets.
  function collectDarkDecls() {
    const decls = [];
    for (const sheet of document.styleSheets) {
      if (sheet.ownerNode === style) continue;
      let rules;
      try {
        rules = sheet.cssRules;
      } catch {
        continue; // cross-origin or not loaded yet
      }
      for (const rule of rules) {
        if (!rule.style || !rule.selectorText || !rule.selectorText.includes('[dark]')) continue;
        for (const prop of rule.style) {
          if (prop.startsWith('--')) decls.push([prop, rule.style.getPropertyValue(prop)]);
        }
      }
    }
    return decls;
  }

  function render() {
    let css = buildCss(settings);
    if (settings.theme !== 'default') {
      if (document.styleSheets.length !== scannedSheets) {
        scannedSheets = document.styleSheets.length;
        darkDecls = collectDarkDecls();
      }
      css += '\n\n' + themeCss(settings.theme, darkDecls);
    }
    if (style.textContent !== css) style.textContent = css;
  }

  function apply(raw) {
    settings = normalize(raw);
    render();
    if (settings.hideShorts) tagShortsChips();
    // The player sizes its video in JS, so let it re-measure after layout changes.
    window.dispatchEvent(new Event('resize'));
  }

  // The search "Shorts" filter chip has no attribute to select it by, so tag it by its text.
  // shortcut: English label only, extend the label list if other UI languages matter.
  function tagShortsChips() {
    for (const chip of document.querySelectorAll('yt-chip-cloud-chip-renderer:not([data-ytc-shorts-chip])')) {
      if (chip.textContent.trim() === 'Shorts') chip.setAttribute('data-ytc-shorts-chip', '');
    }
  }

  new MutationObserver(() => {
    if (settings.hideShorts) tagShortsChips();
    if (settings.theme !== 'default' && document.styleSheets.length !== scannedSheets) render();
  }).observe(document.documentElement, { childList: true, subtree: true });

  // A <link> stylesheet only exposes its rules once loaded.
  document.addEventListener('load', (e) => {
    if (settings.theme !== 'default' && e.target instanceof HTMLLinkElement) {
      scannedSheets = -1;
      render();
    }
  }, true);

  chrome.storage.sync.get(DEFAULTS, apply);
  chrome.storage.onChanged.addListener((_changes, area) => {
    if (area === 'sync') chrome.storage.sync.get(DEFAULTS, apply);
  });
})();
