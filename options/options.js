(function () {
  'use strict';
  const { DEFAULTS, LIMITS, normalize } = globalThis.YTC;
  const status = document.getElementById('status');

  for (const select of document.querySelectorAll('select[data-key]')) {
    select.add(new Option('YouTube default', '0'));
    for (let n = 1; n <= LIMITS[select.dataset.key]; n++) select.add(new Option(String(n), String(n)));
  }

  function read() {
    const raw = {};
    for (const el of document.querySelectorAll('[data-key]')) {
      raw[el.dataset.key] = el.type === 'checkbox' ? el.checked : Number(el.value);
    }
    return normalize(raw);
  }

  function render(settings) {
    for (const el of document.querySelectorAll('[data-key]')) {
      if (el.type === 'checkbox') el.checked = settings[el.dataset.key];
      else el.value = String(settings[el.dataset.key]);
    }
  }

  chrome.storage.sync.get(DEFAULTS, (stored) => render(normalize(stored)));

  document.addEventListener('change', () => {
    chrome.storage.sync.set(read(), () => {
      status.textContent = chrome.runtime.lastError ? `Not saved: ${chrome.runtime.lastError.message}` : 'Saved';
    });
  });
})();
