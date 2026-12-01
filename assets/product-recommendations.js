class ProductRecommendations extends HTMLElement {
  connectedCallback() {
    if (!this.dataset.url || this.classList.contains('is-loaded')) return;
    if (!('IntersectionObserver' in window)) {
      this.load();
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        this.observer.disconnect();
        this.load();
      },
      { rootMargin: '0px 0px 400px 0px' }
    );
    this.observer.observe(this);
  }

  disconnectedCallback() {
    this.observer?.disconnect();
    this.controller?.abort();
  }

  async load() {
    this.controller = new AbortController();
    try {
      const response = await fetch(this.dataset.url, { signal: this.controller.signal });
      if (!response.ok) return;
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const fresh = doc.getElementById(this.id);
      if (!fresh || !fresh.children.length) return;

      this.replaceChildren(...[...fresh.childNodes].map((node) => document.importNode(node, true)));
      if (this.hasAttribute('data-styles')) {
        const style = doc.querySelector('style[data-section-stylesheet]');
        if (style) this.prepend(document.importNode(style, true));
      }
      this.runScripts();
      this.classList.add('is-loaded');
      if (typeof window.themeReveal === 'function') window.themeReveal([this]);
    } catch (error) {
      if (error.name !== 'AbortError') console.error(error);
    }
  }

  runScripts() {
    this.querySelectorAll('script[src]').forEach((old) => {
      const script = document.createElement('script');
      script.src = old.src;
      if (old.type) script.type = old.type;
      old.remove();
      document.head.appendChild(script);
    });
  }
}

if (!customElements.get('product-recommendations')) customElements.define('product-recommendations', ProductRecommendations);
