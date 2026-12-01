export async function fetchCartSection(id) {
  try {
    const response = await fetch(`${window.location.pathname}?sections=${id}`);
    const sections = await response.json();
    return sections[id] || null;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export function sectionHtml(detail, id) {
  return detail?.sections ? detail.sections[id] : undefined;
}

export function adoptSectionStyle(host, doc) {
  const style = doc.querySelector('style[data-section-stylesheet]');
  if (!style) return;
  host.querySelector(':scope > style[data-section-stylesheet]')?.remove();
  host.appendChild(style);
}

export function rememberFocus(root, controls) {
  const active = document.activeElement;
  if (!active || !root.contains(active)) return null;
  const line = active.closest('[data-line-key]');
  return {
    id: active.id,
    key: line?.dataset.lineKey,
    index: [...root.querySelectorAll('[data-line-key]')].indexOf(line),
    control: controls.find((name) => active.classList.contains(name)),
  };
}

export function recallFocus(root, memo, fallback) {
  if (!memo) return;
  let target = memo.id ? document.getElementById(memo.id) : null;
  if (!target && memo.control && memo.index >= 0) {
    const lines = [...root.querySelectorAll('[data-line-key]')];
    const line = lines.find((el) => el.dataset.lineKey === memo.key) || lines[Math.min(memo.index, lines.length - 1)];
    target = line?.querySelector(`.${memo.control}`);
  }
  (target || fallback)?.focus({ preventScroll: true });
}

export function initDragRail(root, selector, signal) {
  const drag = { rail: null, x: 0, scroll: 0, moved: false, suppress: false };
  const end = () => {
    if (!drag.rail) return;
    drag.rail.classList.remove('is-dragging');
    if (drag.moved) {
      drag.suppress = true;
      window.setTimeout(() => {
        drag.suppress = false;
      }, 0);
    }
    drag.rail = null;
  };

  root.addEventListener(
    'pointerdown',
    (event) => {
      if ((event.pointerType && event.pointerType !== 'mouse') || event.button !== 0) return;
      const rail = event.target.closest(selector);
      if (rail) Object.assign(drag, { rail, x: event.clientX, scroll: rail.scrollLeft, moved: false });
    },
    { signal }
  );
  document.addEventListener(
    'pointermove',
    (event) => {
      if (!drag.rail) return;
      const delta = event.clientX - drag.x;
      if (!drag.moved && Math.abs(delta) > 4) {
        drag.moved = true;
        drag.rail.classList.add('is-dragging');
      }
      if (drag.moved) {
        drag.rail.scrollLeft = drag.scroll - delta;
        event.preventDefault();
      }
    },
    { signal }
  );
  document.addEventListener('pointerup', end, { signal });
  document.addEventListener('pointercancel', end, { signal });
  root.addEventListener(
    'click',
    (event) => {
      if (!drag.suppress || !event.target.closest(selector)) return;
      event.preventDefault();
      event.stopPropagation();
    },
    { capture: true, signal }
  );
  root.addEventListener(
    'dragstart',
    (event) => {
      if (event.target.closest?.(selector)) event.preventDefault();
    },
    { signal }
  );
}
