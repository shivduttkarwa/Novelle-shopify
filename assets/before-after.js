const EDGE_SNAP = 14;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

class BeforeAfter extends HTMLElement {
  connectedCallback() {
    this.frame = this.querySelector('.ba-frame');
    if (!this.frame) return;
    this.controller = new AbortController();
    const { signal } = this.controller;
    const frame = this.frame;
    this.range = frame.querySelector('[data-ba-range]');
    this.pct = clamp(parseFloat(frame.dataset.start) || 0, 0, 100);
    this.queued = null;
    this.dragging = false;
    this.pointerX = 0;

    const isHover = (event) => event.pointerType === 'mouse' || event.pointerType === 'pen';

    frame.addEventListener(
      'pointermove',
      (event) => {
        if (this.dragging || isHover(event)) this.track(event);
      },
      { signal }
    );

    frame.addEventListener(
      'pointerdown',
      (event) => {
        if (event.target.closest('a, button, input')) return;
        this.dragging = true;
        frame.setPointerCapture?.(event.pointerId);
        this.track(event);
      },
      { signal }
    );

    const release = () => {
      this.dragging = false;
    };
    frame.addEventListener('pointerup', release, { signal });
    frame.addEventListener('pointercancel', release, { signal });

    // Leaving through an edge should finish the wipe instead of stopping at the last move inside.
    frame.addEventListener(
      'pointerleave',
      (event) => {
        if (!this.dragging && isHover(event)) this.track(event);
      },
      { signal }
    );

    this.range?.addEventListener('input', () => this.apply(parseFloat(this.range.value), false), { signal });

    this.observer = new ResizeObserver(() => this.measure());
    this.observer.observe(frame);
    this.measure();
    this.apply(this.pct, true);
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.observer?.disconnect();
    if (this.queued !== null) cancelAnimationFrame(this.queued);
    this.queued = null;
  }

  measure() {
    this.frame.style.setProperty('--ba-w', `${this.frame.getBoundingClientRect().width}px`);
  }

  apply(next, syncRange) {
    this.pct = clamp(next, 0, 100);
    this.frame.style.setProperty('--ba-pos', `${this.pct}%`);
    if (syncRange && this.range) this.range.value = Math.round(this.pct);
  }

  track(event) {
    this.pointerX = event.clientX;
    if (this.queued !== null) return;
    this.queued = requestAnimationFrame(() => {
      this.queued = null;
      const rect = this.frame.getBoundingClientRect();
      if (!rect.width) return;
      let x = this.pointerX - rect.left;
      if (x <= EDGE_SNAP) x = 0;
      else if (x >= rect.width - EDGE_SNAP) x = rect.width;
      this.apply((x / rect.width) * 100, true);
    });
  }
}

if (!customElements.get('before-after')) customElements.define('before-after', BeforeAfter);
