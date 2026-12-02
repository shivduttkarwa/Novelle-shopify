import { announcePanel } from 'global';

const HOVER = window.matchMedia('(hover: hover) and (pointer: fine)');
const WIDE = window.matchMedia('(min-width: 992px)');
const GRACE = 320;
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
let controller = null;

function initSticky(header, signal) {
  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  update();
  window.addEventListener('scroll', update, { passive: true, signal });
  window.addEventListener('resize', update, { signal });

  document.addEventListener('shopify:inspector:activate', () => header.style.setProperty('position', 'absolute'), { signal });
  document.addEventListener('shopify:inspector:deactivate', () => header.style.removeProperty('position'), { signal });
}

function initNavFit(header, signal) {
  const list = header.querySelector('.nav-list');
  const column = list?.closest('.col-lg-6');
  if (!list || !column) return;

  const fit = () => {
    header.classList.remove('is-nav-collapsed');
    if (!WIDE.matches) return;
    if (list.scrollWidth > column.clientWidth) header.classList.add('is-nav-collapsed');
  };

  fit();
  const observer = new ResizeObserver(fit);
  observer.observe(column);
  document.fonts?.ready.then(() => {
    if (!signal.aborted) fit();
  });
  signal.addEventListener('abort', () => {
    observer.disconnect();
    header.classList.remove('is-nav-collapsed');
  });
}

function initMega(header, signal) {
  const wraps = [...header.querySelectorAll('[data-mega-wrap]')];
  if (!wraps.length) return;

  let open = null;
  let timer = null;
  let scrim = null;

  const clearTimer = () => {
    if (timer) window.clearTimeout(timer);
    timer = null;
  };
  const triggerOf = (wrap) => wrap.querySelector('[data-mega-trigger]');
  const panelOf = (wrap) => {
    const id = triggerOf(wrap)?.getAttribute('aria-controls');
    return id ? document.getElementById(id) : null;
  };
  const within = (wrap, node) => Boolean(node && (wrap.contains(node) || panelOf(wrap)?.contains(node)));
  const focusables = (panel) => [...panel.querySelectorAll(FOCUSABLE)];

  const scrimEl = () => {
    if (scrim) return scrim;
    scrim = document.createElement('div');
    scrim.className = 'mega-scrim';
    scrim.setAttribute('aria-hidden', 'true');
    scrim.addEventListener('mouseenter', () => {
      clearTimer();
      timer = window.setTimeout(hideAll, GRACE);
    });
    scrim.addEventListener('mouseleave', clearTimer);
    scrim.addEventListener('click', hideAll);
    document.body.appendChild(scrim);
    return scrim;
  };
  const setScrim = (visible) => {
    if (!visible && !scrim) return;
    scrimEl().classList.toggle('is-visible', Boolean(visible));
  };

  const place = (wrap) => {
    const panel = panelOf(wrap);
    const trigger = triggerOf(wrap);
    if (!panel || !trigger) return;
    const hostBox = (panel.offsetParent || document.body).getBoundingClientRect();
    if (panel.classList.contains('mega-menu--full')) {
      panel.style.setProperty('--mega-left', `${-hostBox.left}px`);
      return;
    }
    const trigBox = trigger.getBoundingClientRect();
    const half = panel.offsetWidth / 2;
    const pad = 16;
    const vw = document.documentElement.clientWidth;
    let center;
    if (panel.offsetWidth >= vw * 0.6) {
      center = vw / 2;
    } else {
      center = trigBox.left + trigBox.width / 2;
      center = Math.min(Math.max(center, pad + half), vw - pad - half);
    }
    panel.style.setProperty('--mega-left', `${center - hostBox.left}px`);
  };

  function show(wrap) {
    if (open === wrap) return;
    if (open) hide(open);
    const panel = panelOf(wrap);
    const trigger = triggerOf(wrap);
    if (!panel || !trigger) return;
    place(wrap);
    announcePanel('mega');
    wrap.classList.add('is-open');
    panel.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    panel.removeAttribute('aria-hidden');
    panel.removeAttribute('inert');
    setScrim(true);
    open = wrap;
  }

  function hide(wrap) {
    const panel = panelOf(wrap);
    const trigger = triggerOf(wrap);
    wrap.classList.remove('is-open');
    trigger?.setAttribute('aria-expanded', 'false');
    if (panel) {
      panel.classList.remove('is-open');
      panel.setAttribute('aria-hidden', 'true');
      panel.setAttribute('inert', '');
    }
    if (open === wrap) open = null;
    if (!open) setScrim(false);
  }

  function hideAll() {
    wraps.forEach(hide);
  }

  const nextTopLink = (wrap) => wrap.nextElementSibling?.querySelector(':scope > a') || null;

  wraps.forEach((wrap) => {
    const trigger = triggerOf(wrap);
    const panel = panelOf(wrap);
    if (!trigger) return;

    if (HOVER.matches) {
      [wrap, panel].forEach((node) => {
        if (!node) return;
        node.addEventListener(
          'mouseenter',
          () => {
            clearTimer();
            show(wrap);
          },
          { signal }
        );
        node.addEventListener(
          'mouseleave',
          () => {
            clearTimer();
            timer = window.setTimeout(() => hide(wrap), GRACE);
          },
          { signal }
        );
      });
    }

    trigger.addEventListener(
      'focus',
      () => {
        clearTimer();
        show(wrap);
      },
      { signal }
    );

    trigger.addEventListener(
      'click',
      (event) => {
        if (HOVER.matches) return;
        if (open !== wrap) {
          event.preventDefault();
          show(wrap);
        }
      },
      { signal }
    );

    trigger.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Tab' || event.shiftKey || open !== wrap || !panel) return;
        const first = focusables(panel)[0];
        if (!first) return;
        event.preventDefault();
        first.focus();
      },
      { signal }
    );

    panel?.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Tab') return;
        const items = focusables(panel);
        if (event.shiftKey && document.activeElement === items[0]) {
          event.preventDefault();
          trigger.focus();
        } else if (!event.shiftKey && document.activeElement === items[items.length - 1]) {
          const next = nextTopLink(wrap);
          if (!next) return;
          event.preventDefault();
          hide(wrap);
          next.focus();
        }
      },
      { signal }
    );

    [wrap, panel].forEach((node) => {
      node?.addEventListener(
        'focusout',
        (event) => {
          if (!within(wrap, event.relatedTarget)) hide(wrap);
        },
        { signal }
      );
    });
  });

  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || !open) return;
      const trigger = triggerOf(open);
      hide(open);
      trigger?.focus();
    },
    { signal }
  );
  document.addEventListener(
    'click',
    (event) => {
      if (open && !within(open, event.target)) hideAll();
    },
    { signal }
  );
  window.addEventListener(
    'resize',
    () => {
      if (open) place(open);
    },
    { signal }
  );
  document.addEventListener(
    'theme:panel-open',
    (event) => {
      if (event.detail !== 'mega') hideAll();
    },
    { signal }
  );
  window.addEventListener('pagehide', hideAll, { signal });

  signal.addEventListener('abort', () => {
    clearTimer();
    scrim?.remove();
  });
}

function init() {
  controller?.abort();
  controller = new AbortController();
  const header = document.querySelector('[data-header]');
  if (!header) return;
  initSticky(header, controller.signal);
  initNavFit(header, controller.signal);
  initMega(header, controller.signal);
}

init();

document.addEventListener('shopify:section:load', (event) => {
  if (event.target.querySelector('[data-header]')) init();
});
document.addEventListener('shopify:section:unload', (event) => {
  if (event.target.querySelector('[data-header]')) controller?.abort();
});
