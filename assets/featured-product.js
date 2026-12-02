class FeaturedProductMedia extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;
    this.track = this.querySelector('[data-fp-track]');
    this.querySelectorAll('[data-fp-step]').forEach((button) => {
      button.addEventListener('click', () => this.step(Number(button.dataset.fpStep)), { signal });
    });
    this.track?.addEventListener('scroll', () => this.pauseHidden(), { passive: true, signal });
    this.setupModels();
  }

  disconnectedCallback() {
    this.controller?.abort();
  }

  step(direction) {
    if (!this.track) return;
    this.track.scrollBy({ left: direction * this.track.clientWidth, behavior: 'smooth' });
  }

  pauseHidden() {
    window.clearTimeout(this.scrollTimer);
    this.scrollTimer = window.setTimeout(() => {
      const box = this.track.getBoundingClientRect();
      this.track.querySelectorAll('[data-fp-item]').forEach((item) => {
        const rect = item.getBoundingClientRect();
        if (rect.right <= box.left + 1 || rect.left >= box.right - 1) {
          item.querySelectorAll('video').forEach((video) => video.pause());
          item.querySelectorAll('model-viewer').forEach((model) => model.pause?.());
        }
      });
    }, 150);
  }

  setupModels() {
    const models = this.querySelectorAll('model-viewer');
    if (!models.length || !window.Shopify?.loadFeatures) return;
    window.Shopify.loadFeatures([
      {
        name: 'model-viewer-ui',
        version: '1.0',
        onLoad: (errors) => {
          if (errors || !window.Shopify.ModelViewerUI) return;
          models.forEach((model) => new window.Shopify.ModelViewerUI(model));
        },
      },
    ]);
  }
}

if (!customElements.get('featured-product-media')) customElements.define('featured-product-media', FeaturedProductMedia);
