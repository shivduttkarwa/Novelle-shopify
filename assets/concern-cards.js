import { loadSwiper } from 'motion';

class ConcernCards extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    this.el = this.querySelector('.concerns-swiper');
    if (!this.el) return;
    this.query = window.matchMedia('(max-width: 767.98px)');
    this.query.addEventListener('change', () => this.sync(), { signal: this.controller.signal });
    this.addEventListener(
      'shopify:block:select',
      (event) => {
        const cell = event.target.closest('.svc-cell');
        if (!cell || !this.swiper) return;
        const index = this.swiper.slides.indexOf(cell);
        if (index >= 0) this.swiper.slideTo(index);
      },
      { signal: this.controller.signal }
    );
    this.sync();
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.teardown();
  }

  async sync() {
    if (!this.query.matches) {
      this.teardown();
      return;
    }
    if (this.swiper || this.building) return;
    this.building = true;
    try {
      const Swiper = await loadSwiper();
      if (this.isConnected && this.query.matches && !this.swiper) {
        this.swiper = new Swiper(this.el, {
          slidesPerView: 1.12,
          spaceBetween: 14,
          speed: 620,
          grabCursor: true,
          watchOverflow: true,
          watchSlidesProgress: true,
          wrapperClass: 'svc-cards',
          slideClass: 'svc-cell',
        });
      }
    } catch (error) {
      console.error(error);
    } finally {
      this.building = false;
    }
  }

  teardown() {
    this.swiper?.destroy(true, true);
    this.swiper = null;
  }
}

if (!customElements.get('concern-cards')) customElements.define('concern-cards', ConcernCards);
