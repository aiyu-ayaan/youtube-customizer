(function () {
  'use strict';
  const { DEFAULTS, SCHEMA, normalize } = globalThis.YTC;
  const status = document.getElementById('status');

  const LABELS = {
    theme: { default: 'YouTube default', black: 'Pure black (OLED)', dim: 'Dim blue-grey', midnight: 'Midnight blue' },
    defaultSpeed: { 0: 'YouTube default' },
    defaultQuality: {
      auto: 'YouTube default', hd2160: '2160p (4K)', hd1440: '1440p', hd1080: '1080p', hd720: '720p',
      large: '480p', medium: '360p', small: '240p', tiny: '144p',
    },
  };

  for (const select of document.querySelectorAll('select[data-key]')) {
    const key = select.dataset.key;
    const field = SCHEMA[key];
    if (field.kind === 'int') {
      select.add(new Option('YouTube default', '0'));
      for (let n = 1; n <= field.max; n++) select.add(new Option(String(n), String(n)));
    } else {
      for (const value of field.values) select.add(new Option(LABELS[key]?.[value] ?? (key === 'defaultSpeed' ? `${value}x` : String(value)), String(value)));
    }
  }

  const fields = () => document.querySelectorAll('input[data-key], select[data-key]');

  function showRangeValues() {
    for (const range of document.querySelectorAll('input[type="range"]')) {
      range.parentElement.querySelector('output').value = range.value + range.dataset.suffix;
    }
  }

  function read() {
    const raw = {};
    for (const el of fields()) raw[el.dataset.key] = el.type === 'checkbox' ? el.checked : el.value;
    return normalize(raw);
  }

  function render(settings) {
    for (const el of fields()) {
      if (el.type === 'checkbox') el.checked = settings[el.dataset.key];
      else el.value = String(settings[el.dataset.key]);
    }
    showRangeValues();
  }

  function save() {
    chrome.storage.sync.set(read(), () => {
      status.textContent = chrome.runtime.lastError ? `Not saved: ${chrome.runtime.lastError.message}` : 'Saved';
    });
  }

  chrome.storage.sync.get(DEFAULTS, (stored) => render(normalize(stored)));

  document.addEventListener('input', (e) => {
    if (e.target.type === 'range') showRangeValues();
  });
  document.addEventListener('change', save);

  document.getElementById('reset-filters').addEventListener('click', () => {
    for (const key of ['brightness', 'contrast', 'saturation']) {
      document.querySelector(`[data-key="${key}"]`).value = String(DEFAULTS[key]);
    }
    showRangeValues();
    save();
  });
})();
