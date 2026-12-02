const LOCKING_PANELS = '[data-cart-drawer].is-open, [data-search-overlay].is-open, [data-mobile-nav].is-open';

let lastInputWasKeyboard = false;

document.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Tab' || event.key === 'Escape') lastInputWasKeyboard = true;
  },
  true
);

document.addEventListener(
  'pointerdown',
  () => {
    lastInputWasKeyboard = false;
  },
  true
);

export function restoreFocus(element) {
  if (element && lastInputWasKeyboard) element.focus();
}

export function lockBodyScroll() {
  const gutter = window.innerWidth - document.documentElement.clientWidth;
  document.documentElement.style.setProperty('--scrollbar-width', `${gutter}px`);
  document.body.classList.add('scroll-locked');
}

export function unlockBodyScroll() {
  if (document.querySelector(LOCKING_PANELS)) return;
  document.body.classList.remove('scroll-locked');
  document.documentElement.style.removeProperty('--scrollbar-width');
}

export function unlockBodyScrollAfter(panel, duration = 800) {
  if (!panel) {
    unlockBodyScroll();
    return;
  }

  let settled = false;

  const finish = () => {
    if (settled) return;
    settled = true;
    panel.removeEventListener('transitionend', onTransitionEnd);
    if (!panel.classList.contains('is-open')) unlockBodyScroll();
  };

  const onTransitionEnd = (event) => {
    if (event.target === panel) finish();
  };

  panel.addEventListener('transitionend', onTransitionEnd);
  window.setTimeout(finish, duration);
}

export function announcePanel(name) {
  document.dispatchEvent(new CustomEvent('theme:panel-open', { detail: name }));
}

export function onOtherPanelOpen(name, close, signal) {
  document.addEventListener(
    'theme:panel-open',
    (event) => {
      if (event.detail !== name) close();
    },
    { signal }
  );
}

const isolated = new Map();

export function isolate(owner, keepers = []) {
  release(owner);
  const path = new Set();
  [owner, ...keepers].filter(Boolean).forEach((node) => {
    for (let el = node; el && el !== document.body; el = el.parentElement) path.add(el);
  });
  const changed = [];
  path.forEach((el) => {
    [...(el.parentElement?.children || [])].forEach((sibling) => {
      if (path.has(sibling) || sibling.inert || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(sibling.tagName)) return;
      sibling.inert = true;
      changed.push(sibling);
    });
  });
  isolated.set(owner, changed);
}

export function release(owner) {
  (isolated.get(owner) || []).forEach((el) => {
    el.inert = false;
  });
  isolated.delete(owner);
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}
