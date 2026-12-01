const DELAY = 5000;

class TestimonialField extends HTMLElement {
  connectedCallback() {
    this.persons = [...this.querySelectorAll('.testi-person')];
    if (this.persons.length < 2) return;
    this.controller = new AbortController();
    const { signal } = this.controller;
    this.bubbles = [...this.querySelectorAll('.testi-bubble')];
    this.dots = [...this.querySelectorAll('.testi-dot')];
    this.current = 0;
    this.timer = null;
    this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reduced = this.motion.matches;
    this.editorPaused = false;

    this.motion.addEventListener(
      'change',
      (event) => {
        this.reduced = event.matches;
        if (this.reduced) this.stop();
        else this.start();
      },
      { signal }
    );

    this.bubbles.concat(this.dots).forEach((control) => {
      const select = () => {
        this.show(Number(control.dataset.testiTarget));
        this.start();
      };
      control.addEventListener(
        'pointerenter',
        (event) => {
          if (event.pointerType === 'mouse') select();
        },
        { signal }
      );
      control.addEventListener('click', select, { signal });
      control.addEventListener('focus', select, { signal });
    });

    this.dots.forEach((dot, index) => {
      dot.tabIndex = index === 0 ? 0 : -1;
      dot.addEventListener(
        'keydown',
        (event) => {
          const count = this.dots.length;
          const keys = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: count - 1 };
          if (!(event.key in keys)) return;
          event.preventDefault();
          const next = (keys[event.key] + count) % count;
          this.show(next);
          this.dots[next].focus();
          this.start();
        },
        { signal }
      );
    });

    const surface = this.querySelector('.testi-field') || this;
    let startX = null;
    let startY = null;
    surface.addEventListener(
      'touchstart',
      (event) => {
        if (event.touches.length !== 1) {
          startX = null;
          return;
        }
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
        this.stop();
      },
      { passive: true, signal }
    );
    surface.addEventListener(
      'touchend',
      (event) => {
        if (startX === null) {
          this.start();
          return;
        }
        const dx = event.changedTouches[0].clientX - startX;
        const dy = event.changedTouches[0].clientY - startY;
        startX = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) this.show(dx < 0 ? this.current + 1 : this.current - 1);
        this.start();
      },
      { passive: true, signal }
    );
    surface.addEventListener(
      'touchcancel',
      () => {
        startX = null;
        this.start();
      },
      { passive: true, signal }
    );

    this.addEventListener('mouseenter', () => this.stop(), { signal });
    this.addEventListener('mouseleave', () => this.start(), { signal });
    this.addEventListener('focusin', () => this.stop(), { signal });
    this.addEventListener(
      'focusout',
      (event) => {
        if (!this.contains(event.relatedTarget)) this.start();
      },
      { signal }
    );
    document.addEventListener('visibilitychange', () => (document.hidden ? this.stop() : this.start()), { signal });

    this.addEventListener(
      'shopify:block:select',
      (event) => {
        const card = event.target.closest('.testi-person');
        if (!card) return;
        this.editorPaused = true;
        this.show(Number(card.dataset.testiCard));
        this.stop();
      },
      { signal }
    );
    this.addEventListener(
      'shopify:block:deselect',
      () => {
        this.editorPaused = false;
        this.start();
      },
      { signal }
    );

    this.show(0);
    this.start();
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.stop();
  }

  show(index) {
    this.current = (index + this.persons.length) % this.persons.length;
    this.persons.forEach((el, i) => {
      const active = i === this.current;
      el.classList.toggle('is-active', active);
      if (active) {
        el.removeAttribute('aria-hidden');
        el.removeAttribute('inert');
      } else {
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('inert', '');
      }
    });
    this.bubbles.forEach((el) => el.classList.toggle('is-active', Number(el.dataset.testiTarget) === this.current));
    this.dots.forEach((el, i) => {
      const active = i === this.current;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', active ? 'true' : 'false');
      el.tabIndex = active ? 0 : -1;
    });
  }

  start() {
    this.stop();
    if (this.reduced || document.hidden || this.editorPaused) return;
    this.timer = window.setInterval(() => this.show(this.current + 1), DELAY);
  }

  stop() {
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
  }
}

if (!customElements.get('testimonial-field')) customElements.define('testimonial-field', TestimonialField);
