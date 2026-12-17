// Runs in the page's own JS world (manifest "world": "MAIN") so it can call YouTube's player
// API on #movie_player. Settings arrive from content.js as a JSON string in a DOM event.
(function () {
  'use strict';
  const { pickQuality, stepSpeed } = globalThis.YTCPlayer;

  let s = null;
  let appliedFor = ''; // video id the defaults were last applied to
  const boost = { ctx: null, gain: null, video: null };
  const ab = { a: null, b: null };

  const player = () => document.getElementById('movie_player');
  const video = () => document.querySelector('#movie_player video');

  // ---- on-screen message ----
  let toast = null;
  let toastTimer = 0;
  function showToast(text) {
    const p = player();
    if (!p) return;
    if (!toast) {
      toast = document.createElement('div');
      Object.assign(toast.style, {
        position: 'absolute', top: '12%', left: '50%', transform: 'translateX(-50%)', zIndex: '70',
        padding: '6px 14px', borderRadius: '6px', background: 'rgba(0, 0, 0, 0.75)', color: '#fff',
        font: '500 16px/1.3 Roboto, Arial, sans-serif', pointerEvents: 'none', transition: 'opacity 0.3s',
      });
    }
    if (toast.parentNode !== p) p.appendChild(toast);
    toast.textContent = text;
    toast.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.style.opacity = '0'; }, 1200);
  }

  function clock(seconds) {
    const t = Math.floor(seconds);
    const hms = [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60];
    if (!hms[0]) hms.shift();
    return hms.map((n, i) => (i ? String(n).padStart(2, '0') : String(n))).join(':');
  }

  // ---- speed, quality, autoplay ----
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
    ab.a = ab.b = null;
    if (s.defaultSpeed) setSpeed(s.defaultSpeed);
    const quality = pickQuality(levels, s.defaultQuality);
    if (quality) p.setPlaybackQualityRange?.(quality, quality);
  }

  // ---- volume boost ----
  function applyBoost() {
    const v = video();
    if (!s || !v) return;
    if (s.volumeBoost <= 1 && !boost.gain) return; // never routed, nothing to undo
    if (boost.video !== v) {
      try {
        boost.ctx ??= new AudioContext();
        // An element can only be connected once; after this its sound always goes through the gain.
        const source = boost.ctx.createMediaElementSource(v);
        boost.gain = boost.ctx.createGain();
        source.connect(boost.gain).connect(boost.ctx.destination);
        boost.video = v;
      } catch {
        return;
      }
    }
    boost.gain.gain.value = s.volumeBoost;
    resumeAudio();
  }

  // Chrome starts an AudioContext suspended until the user interacts with the page.
  function resumeAudio() {
    if (boost.ctx?.state === 'suspended') boost.ctx.resume().catch(() => {});
  }
  for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, resumeAudio, true);

  // ---- loop, A-B loop, screenshot ----
  function toggleLoop(v) {
    v.loop = !v.loop;
    showToast(v.loop ? 'Loop on' : 'Loop off');
  }

  function stepAbLoop(v) {
    if (ab.a === null) {
      ab.a = v.currentTime;
      showToast(`A-B loop: start ${clock(ab.a)}, press Shift+A again to set the end`);
    } else if (ab.b === null) {
      ab.b = v.currentTime;
      if (ab.b < ab.a) [ab.a, ab.b] = [ab.b, ab.a];
      if (ab.b - ab.a < 0.5) {
        ab.a = ab.b = null;
        showToast('A-B loop off (section too short)');
        return;
      }
      v.currentTime = ab.a;
      showToast(`A-B loop: ${clock(ab.a)} to ${clock(ab.b)}`);
    } else {
      ab.a = ab.b = null;
      showToast('A-B loop off');
    }
  }

  document.addEventListener('timeupdate', (e) => {
    const v = e.target;
    if (ab.b !== null && v === video() && v.currentTime >= ab.b) v.currentTime = ab.a;
  }, true);

  function screenshot(v) {
    if (!v.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    try {
      canvas.getContext('2d').drawImage(v, 0, 0);
    } catch {
      showToast('Screenshot failed');
      return;
    }
    const title = document.title.replace(/ - YouTube$/, '').replace(/[\\/:*?"<>|]/g, '_').trim() || 'youtube';
    const name = `${title} ${clock(v.currentTime).replace(/:/g, '-')}.png`;
    canvas.toBlob((blob) => {
      if (!blob) {
        showToast('Screenshot failed');
        return;
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      showToast('Screenshot saved');
    }, 'image/png');
  }

  // ---- speed badge ----
  // Lives in the control bar so it fades in and out with the seekbar; shown only off 1x.
  const badge = document.createElement('div');
  Object.assign(badge.style, {
    position: 'absolute', right: '0', bottom: 'calc(100% + 12px)', zIndex: '60',
    padding: '4px 10px', borderRadius: '8px', background: 'rgba(0, 0, 0, 0.45)',
    backdropFilter: 'blur(6px)', color: '#fff', font: '500 14px/1.4 Roboto, Arial, sans-serif',
    pointerEvents: 'none', display: 'none',
  });

  function updateBadge() {
    const v = video();
    const controls = document.querySelector('#movie_player .ytp-chrome-bottom');
    if (!v || !controls) return;
    if (badge.parentNode !== controls) controls.appendChild(badge);
    const rate = Math.round(v.playbackRate * 100) / 100;
    badge.textContent = `${rate}x`;
    badge.style.display = rate === 1 ? 'none' : '';
  }
  document.addEventListener('ratechange', updateBadge, true);

  // ---- keyboard shortcuts ----
  document.addEventListener('keydown', (e) => {
    if (!s?.shortcuts || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const v = video();
    if (!v || !location.pathname.startsWith('/watch')) return;
    const key = (e.shiftKey ? 'Shift+' : '') + e.code; // e.code: same physical key on any layout
    switch (key) {
      case 'BracketLeft':
      case 'BracketRight':
        setSpeed(stepSpeed(v.playbackRate, key === 'BracketLeft' ? -1 : 1));
        showToast(`Speed ${v.playbackRate}x`);
        break;
      case 'Backslash':
        setSpeed(s.defaultSpeed || 1);
        showToast(`Speed ${v.playbackRate}x`);
        break;
      case 'Shift+KeyL':
        toggleLoop(v);
        break;
      case 'Shift+KeyA':
        stepAbLoop(v);
        break;
      case 'Shift+KeyS':
        screenshot(v);
        break;
      default:
        return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  // ---- wiring ----
  function onPlayerEvent() {
    applyDefaults();
    updateBadge();
    applyBoost();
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
