import { loadSwiper } from 'motion';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

class ThemeSlider extends HTMLElement {
  async connectedCallback() {
    this.controller = new AbortController();
    const el = this.querySelector('.swiper');
    if (!el) return;

    let options = {};
    try {
      options = JSON.parse(this.dataset.options || '{}');
    } catch (error) {
      options = {};
    }

    let Swiper;
    try {
      Swiper = await loadSwiper();
    } catch (error) {
      console.error(error);
      return;
    }
    if (!this.isConnected || this.swiper) return;

    const prevEl = this.querySelector('[data-slider-prev]');
    const nextEl = this.querySelector('[data-slider-next]');
    const pagination = this.querySelector('[data-slider-pagination]');
    if (reducedMotion) options.speed = 0;
    if (prevEl && nextEl) options.navigation = { prevEl, nextEl };
    if (pagination) options.pagination = { el: pagination, clickable: true };

    this.swiper = new Swiper(el, options);

    this.addEventListener(
      'shopify:block:select',
      (event) => {
        const slide = event.target.closest('.swiper-slide');
        if (!slide || !this.swiper) return;
        const index = this.swiper.slides.indexOf(slide);
        if (index >= 0) this.swiper.slideTo(index);
      },
      { signal: this.controller.signal }
    );
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.swiper?.destroy(true, true);
    this.swiper = null;
  }
}

if (!customElements.get('theme-slider')) customElements.define('theme-slider', ThemeSlider);
