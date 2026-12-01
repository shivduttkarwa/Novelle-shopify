import { loadSwiper } from 'motion';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function pauseMedia(slide) {
  slide.querySelectorAll('video').forEach((video) => video.pause());
  slide.querySelectorAll('iframe').forEach((frame) => {
    const src = frame.getAttribute('src') || '';
    if (src.includes('youtube')) {
      frame.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
    } else if (src.includes('vimeo')) {
      frame.contentWindow?.postMessage('{"method":"pause"}', '*');
    }
  });
  slide.querySelectorAll('model-viewer').forEach((model) => model.pause?.());
}

class ProductGallery extends HTMLElement {
  async connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;
    this.slides = [...this.querySelectorAll('.pdp-slide')];
    this.thumbs = [...this.querySelectorAll('[data-thumb]')];
    this.index = Number(this.dataset.initial) || 0;

    this.thumbs.forEach((thumb) => {
      thumb.addEventListener('click', () => this.go(Number(thumb.dataset.index) || 0), { signal });
    });
    this.querySelector('[data-zoom]')?.addEventListener('click', (event) => this.zoom(event.currentTarget), { signal });
    this.closest('product-page')?.addEventListener('pdp:variant-change', (event) => this.showMedia(event.detail.mediaId), {
      signal,
    });

    this.setupModels();

    const el = this.querySelector('.pdp-swiper');
    if (!el || this.slides.length < 2) return;

    let Swiper;
    try {
      Swiper = await loadSwiper();
    } catch (error) {
      console.error(error);
      return;
    }
    if (!this.isConnected || this.swiper) return;

    this.swiper = new Swiper(el, {
      slidesPerView: 1,
      speed: reducedMotion ? 0 : 420,
      initialSlide: this.index,
      noSwipingSelector: 'video, iframe, model-viewer, button',
      navigation: {
        nextEl: this.querySelector('.pdp-nav--next'),
        prevEl: this.querySelector('.pdp-nav--prev'),
      },
      on: {
        slideChange: (swiper) => this.setActive(swiper.activeIndex),
      },
    });
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.swiper?.destroy(true, true);
    this.swiper = null;
  }

  go(index) {
    if (this.swiper) {
      this.swiper.slideTo(index);
      return;
    }
    const slide = this.slides[index];
    const wrapper = slide?.parentElement;
    if (wrapper) wrapper.scrollTo({ left: slide.offsetLeft, behavior: reducedMotion ? 'auto' : 'smooth' });
    this.setActive(index);
  }

  setActive(index) {
    const previous = this.slides[this.index];
    if (previous && index !== this.index) pauseMedia(previous);
    this.index = index;
    this.thumbs.forEach((thumb) => {
      const active = Number(thumb.dataset.index) === index;
      thumb.classList.toggle('is-active', active);
      if (active) thumb.setAttribute('aria-current', 'true');
      else thumb.removeAttribute('aria-current');
    });
    const slide = this.slides[index];
    const xr = this.querySelector('[data-shopify-xr]');
    if (xr && slide?.dataset.mediaType === 'model') xr.dataset.shopifyModel3dId = slide.dataset.mediaId;
  }

  showMedia(mediaId) {
    if (!mediaId) return;
    const index = this.slides.findIndex((slide) => slide.dataset.mediaId === String(mediaId));
    if (index >= 0 && index !== this.index) this.go(index);
  }

  zoom(trigger) {
    const lightbox = document.getElementById(this.dataset.lightbox);
    if (!lightbox || typeof lightbox.open !== 'function') return;
    const slide = this.slides[this.index];
    let target = slide?.dataset.lightboxIndex;
    if (target === undefined) {
      const nextImage = this.slides.slice(this.index).find((item) => item.dataset.lightboxIndex !== undefined);
      target = nextImage?.dataset.lightboxIndex ?? 0;
    }
    lightbox.open(Number(target), trigger);
  }

  setupModels() {
    const models = this.querySelectorAll('model-viewer');
    const data = this.querySelector('[data-pdp-models]');
    if (!models.length || !window.Shopify?.loadFeatures) return;

    window.Shopify.loadFeatures([
      {
        name: 'model-viewer-ui',
        version: '1.0',
        onLoad: (errors) => {
          if (errors || !window.Shopify.ModelViewerUI) return;
          models.forEach((model) => {
            this.modelUi = this.modelUi || [];
            this.modelUi.push(new window.Shopify.ModelViewerUI(model));
          });
        },
      },
    ]);

    if (!data) return;
    const setupXr = () => {
      if (!window.ShopifyXR) {
        document.addEventListener('shopify_xr_initialized', setupXr, { once: true });
        return;
      }
      try {
        window.ShopifyXR.addModels(JSON.parse(data.textContent));
        window.ShopifyXR.setupXRElements();
      } catch (error) {
        console.error(error);
      }
    };
    window.Shopify.loadFeatures([
      {
        name: 'shopify-xr',
        version: '1.0',
        onLoad: (errors) => {
          if (!errors) setupXr();
        },
      },
    ]);
  }
}

if (!customElements.get('product-gallery')) customElements.define('product-gallery', ProductGallery);
