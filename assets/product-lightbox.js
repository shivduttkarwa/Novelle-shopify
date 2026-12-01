import { loadSwiper } from 'motion';
import { lockBodyScroll, unlockBodyScrollAfter } from 'global';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOCUSABLE = 'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

class ProductLightbox extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;
    this.count = this.querySelector('[data-lightbox-count]');

    this.querySelector('[data-lightbox-close]')?.addEventListener('click', () => this.close(), { signal });
    this.addEventListener(
      'click',
      (event) => {
        const target = event.target;
        if (target === this || target.classList.contains('swiper-slide') || target.classList.contains('swiper-zoom-container')) this.close();
      },
      { signal }
    );
    this.addEventListener('keydown', (event) => this.onKeydown(event), { signal });
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.swiper?.destroy(true, true);
    this.swiper = null;
    if (this.classList.contains('is-open')) unlockBodyScrollAfter(null);
  }

  get isOpen() {
    return this.classList.contains('is-open');
  }

  async open(index = 0, trigger = null) {
    this.trigger = trigger;
    this.classList.add('is-open');
    this.removeAttribute('inert');
    this.setAttribute('aria-hidden', 'false');
    lockBodyScroll();
    this.querySelector('[data-lightbox-close]')?.focus();

    if (!this.swiper) {
      let Swiper;
      try {
        Swiper = await loadSwiper();
      } catch (error) {
        console.error(error);
        return;
      }
      if (!this.isConnected) return;
      this.swiper = new Swiper(this.querySelector('.pdp-lightbox-swiper'), {
        slidesPerView: 1,
        speed: reducedMotion ? 0 : 360,
        zoom: { maxRatio: 2.5 },
        keyboard: { enabled: false },
        navigation: {
          nextEl: this.querySelector('.pdp-lightbox-nav--next'),
          prevEl: this.querySelector('.pdp-lightbox-nav--prev'),
        },
        on: {
          slideChange: () => this.updateCount(),
        },
      });
    }

    if (!this.isOpen) return;
    this.swiper.keyboard?.enable();
    this.swiper.slideTo(index, 0);
    this.updateCount();
  }

  close() {
    if (!this.isOpen) return;
    this.classList.remove('is-open');
    this.setAttribute('aria-hidden', 'true');
    this.setAttribute('inert', '');
    this.swiper?.keyboard?.disable();
    this.swiper?.zoom?.out();
    unlockBodyScrollAfter(this, 600);
    this.trigger?.focus({ preventScroll: true });
  }

  updateCount() {
    if (this.count && this.swiper) this.count.textContent = `${this.swiper.activeIndex + 1} / ${this.swiper.slides.length}`;
  }

  onKeydown(event) {
    if (!this.isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = [...this.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null && !el.classList.contains('swiper-button-disabled'));
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}

if (!customElements.get('product-lightbox')) customElements.define('product-lightbox', ProductLightbox);
