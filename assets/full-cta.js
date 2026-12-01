const GRACE = 130;
const GAP = 2;
const OPEN = 24.5;
const EDGE = 1;

class FullCta extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;
    this.items = [];
    this.open = null;

    this.querySelectorAll('.fullcta-spot').forEach((spot) => {
      const dot = spot.querySelector('.fullcta-spot-dot');
      const card = spot.querySelector('.fullcta-spot-card');
      if (!dot || !card) return;
      const item = { spot, dot, card, timer: null };
      this.items.push(item);

      [dot, card].forEach((target) => {
        target.addEventListener(
          'pointerenter',
          (event) => {
            if (event.pointerType !== 'mouse') return;
            window.clearTimeout(item.timer);
            this.show(item);
          },
          { signal }
        );
        target.addEventListener(
          'pointerleave',
          (event) => {
            if (event.pointerType !== 'mouse') return;
            window.clearTimeout(item.timer);
            item.timer = window.setTimeout(() => {
              if (!spot.matches(':hover') && !spot.contains(document.activeElement)) this.hide(item);
            }, GRACE);
          },
          { signal }
        );
      });

      card.addEventListener(
        'pointerenter',
        (event) => {
          if (event.pointerType === 'mouse' && spot.classList.contains('is-open')) spot.classList.add('is-expanded');
        },
        { signal }
      );
      card.addEventListener(
        'pointerleave',
        (event) => {
          if (event.pointerType === 'mouse' && !spot.contains(document.activeElement)) spot.classList.remove('is-expanded');
        },
        { signal }
      );

      dot.addEventListener(
        'click',
        () => {
          if (spot.classList.contains('is-open') && spot.classList.contains('is-expanded')) {
            this.hide(item);
            return;
          }
          this.show(item);
          spot.classList.add('is-expanded');
        },
        { signal }
      );
      spot.addEventListener(
        'focusout',
        (event) => {
          if (!spot.contains(event.relatedTarget)) this.hide(item);
        },
        { signal }
      );
      spot.addEventListener(
        'keydown',
        (event) => {
          if (event.key !== 'Escape' || !spot.classList.contains('is-open')) return;
          this.hide(item);
          dot.focus();
        },
        { signal }
      );
      spot.addEventListener(
        'shopify:block:select',
        () => {
          this.show(item);
          spot.classList.add('is-expanded');
        },
        { signal }
      );
      spot.addEventListener('shopify:block:deselect', () => this.hide(item), { signal });
    });

    if (this.items.length) this.classList.add('is-popup-js');
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.items?.forEach((item) => window.clearTimeout(item.timer));
  }

  show(item) {
    if (this.open && this.open !== item) this.hide(this.open);
    this.open = item;
    this.place(item);
    item.spot.classList.remove('is-expanded');
    item.spot.classList.add('is-open');
    item.dot.setAttribute('aria-expanded', 'true');
  }

  place(item) {
    const rem = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
    const frame = this.getBoundingClientRect();
    const dot = item.dot.getBoundingClientRect();
    const mid = dot.left + dot.width / 2;
    const right = frame.right - mid;
    const need = (GAP + OPEN + EDGE) * rem;
    item.spot.dataset.side = right >= need || right >= mid - frame.left ? 'right' : 'left';
  }

  hide(item) {
    item.spot.classList.remove('is-open', 'is-expanded');
    item.dot.setAttribute('aria-expanded', 'false');
    if (this.open === item) this.open = null;
  }
}

if (!customElements.get('full-cta')) customElements.define('full-cta', FullCta);
