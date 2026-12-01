let over = false;
let opened = false;
const waiting = [];
const onOpen = [];

window.themePreloader = {
  onOpen(callback) {
    if (opened || over) callback();
    else onOpen.push(callback);
  },
  onDone(callback) {
    if (over) callback();
    else waiting.push(callback);
  },
};

function openGate() {
  if (opened) return;
  opened = true;
  while (onOpen.length) onOpen.shift()();
  document.dispatchEvent(new CustomEvent('theme:preload-open'));
}

function release() {
  openGate();
  over = true;
  while (waiting.length) waiting.shift()();
  document.dispatchEvent(new CustomEvent('theme:preloaded'));
}

function init() {
  const overlay = document.getElementById('Preloader');
  if (!overlay) {
    release();
    return;
  }

  const root = document.documentElement;
  const shownAt = Date.now();
  const minimum = parseInt(overlay.dataset.minimum, 10) || 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TOP_UP = 420;
  const LEAVE = reduced ? 0 : 380;
  const FADE = reduced ? 300 : 650;
  let shown = 0;
  let done = false;
  let doneAt = 0;
  let doneFrom = 0;

  root.classList.add('preloading');

  const loaded = () => {
    const assets = document.images.length;
    if (!assets) return document.readyState === 'complete' ? 1 : 0.75;
    let ready = 0;
    for (const image of document.images) if (image.complete) ready++;
    return ready / assets;
  };

  const tick = () => {
    if (over) return;
    if (done) {
      const k = Math.min(1, (Date.now() - doneAt) / TOP_UP);
      shown = doneFrom + (1 - doneFrom) * k;
    } else {
      const elapsed = (Date.now() - shownAt) / Math.max(minimum, 1);
      const target = Math.min(0.94, Math.max(loaded(), elapsed * 0.9));
      shown += (target - shown) * 0.06;
    }
    overlay.style.setProperty('--preload-p', shown.toFixed(3));
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const leave = () => {
    overlay.classList.add('is-leaving');
    openGate();
    window.setTimeout(() => {
      overlay.classList.add('is-done');
      root.classList.remove('preloading');
      release();
      window.setTimeout(() => overlay.remove(), FADE);
    }, LEAVE);
  };

  const dismiss = () => {
    if (done) return;
    done = true;
    doneAt = Date.now();
    doneFrom = shown;
    window.setTimeout(leave, Math.max(TOP_UP + 80, minimum - (Date.now() - shownAt)));
  };

  if (document.readyState === 'complete') dismiss();
  else window.addEventListener('load', dismiss);

  window.setTimeout(dismiss, minimum + 8000);
}

init();
