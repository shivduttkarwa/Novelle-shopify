import { loadSwiper } from 'motion';

class ProductSpotlight extends HTMLElement {
  async connectedCallback() {
    this.controller = new AbortController();
    const el = this.querySelector('.spot-slider');
    if (!el) return;

    let Swiper;
    try {
      Swiper = await loadSwiper();
    } catch (error) {
      console.error(error);
      return;
    }
    if (!this.isConnected || this.swiper) return;

    const { signal } = this.controller;
    this.figures = [...this.querySelectorAll('.spot-figure')];
    this.stack = this.querySelector('.spot-figures');
    this.shown = 0;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = reduced ? 0 : parseInt(this.dataset.autoplay, 10) || 0;
    const prevEl = this.querySelector('.spot-prev');
    const nextEl = this.querySelector('.spot-next');
    const dots = this.querySelector('.spot-dots');
    const sync = (swiper) => this.syncFigures(swiper.realIndex);

    this.swiper = new Swiper(el, {
      effect: 'fade',
      fadeEffect: { crossFade: true },
      speed: reduced ? 0 : 620,
      spaceBetween: 30,
      watchOverflow: true,
      grabCursor: true,
      keyboard: { enabled: true },
      rewind: delay > 0,
      navigation: prevEl && nextEl ? { prevEl, nextEl } : false,
      pagination: dots ? { el: dots, clickable: true } : false,
      autoplay: delay > 0 ? { delay: delay * 1000, disableOnInteraction: false, pauseOnMouseEnter: true } : false,
      on: { init: sync, slideChange: sync },
    });

    if (delay > 0) {
      this.addEventListener('focusin', () => this.swiper?.autoplay.stop(), { signal });
      this.addEventListener(
        'focusout',
        (event) => {
          if (!this.contains(event.relatedTarget)) this.swiper?.autoplay.start();
        },
        { signal }
      );
    }

    this.addEventListener(
      'shopify:block:select',
      (event) => {
        const slide = event.target.closest('.swiper-slide');
        if (!slide || !this.swiper) return;
        const index = this.swiper.slides.indexOf(slide);
        if (index >= 0) this.swiper.slideTo(index);
        if (delay > 0) this.swiper.autoplay.stop();
      },
      { signal }
    );
    this.addEventListener(
      'shopify:block:deselect',
      () => {
        if (delay > 0) this.swiper?.autoplay.start();
      },
      { signal }
    );
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.swiper?.destroy(true, true);
    this.swiper = null;
  }

  syncFigures(index) {
    const total = this.figures.length;
    if (!total) return;
    const forward = (((index - this.shown) % total) + total) % total;
    const back = (((this.shown - index) % total) + total) % total;

    if (this.stack) {
      this.stack.classList.toggle('is-prev', back < forward);
      this.stack.classList.toggle('is-next', back >= forward);
    }

    this.figures.forEach((figure, i) => {
      figure.classList.toggle('is-leaving', i === this.shown && i !== index);
      figure.classList.toggle('is-active', i === index);
    });

    this.shown = index;
  }
}

if (!customElements.get('product-spotlight')) customElements.define('product-spotlight', ProductSpotlight);
