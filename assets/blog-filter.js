class BlogFilter extends HTMLElement {
  connectedCallback() {
    this.here = location.pathname + location.search;
    this.controller = null;
    this.onClick = this.onClick.bind(this);
    this.onPop = this.onPop.bind(this);
    this.addEventListener('click', this.onClick);
    window.addEventListener('popstate', this.onPop);
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.onClick);
    window.removeEventListener('popstate', this.onPop);
    if (this.controller) this.controller.abort();
  }

  onClick(event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('.blog-cats a.pill');
    if (!link || !this.contains(link) || link.classList.contains('is-active')) return;
    event.preventDefault();
    this.load(link.href, false);
  }

  onPop() {
    const to = location.pathname + location.search;
    if (to !== this.here) this.load(location.href, true);
  }

  swap(selector, doc) {
    const target = this.querySelector(selector);
    const source = doc.querySelector(selector);
    if (!target || !source) return;
    target.replaceChildren(...Array.from(source.childNodes).map((node) => document.importNode(node, true)));
  }

  async load(url, isPop) {
    if (this.controller) this.controller.abort();
    this.controller = new AbortController();
    const body = this.querySelector('.blog-body');
    this.classList.add('is-loading');
    if (body) body.setAttribute('aria-busy', 'true');

    try {
      const response = await fetch(url, { signal: this.controller.signal });
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');

      this.swap('.blog-body', doc);
      this.swap('.blog-cats', doc);
      this.swap('.shop-hero-title', doc);
      this.swap('.breadcrumb', doc);

      if (doc.title) document.title = doc.title;
      if (!isPop) history.pushState({ blogFilter: 1 }, '', url);
      this.here = location.pathname + location.search;

      const fresh = this.querySelectorAll('.blog-body .reveal-js');
      if (typeof window.themeReveal === 'function') {
        window.themeReveal(fresh);
      } else {
        fresh.forEach((node) => {
          node.style.visibility = 'visible';
        });
      }
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      location.href = url;
      return;
    }

    this.controller = null;
    this.classList.remove('is-loading');
    const current = this.querySelector('.blog-body');
    if (current) current.setAttribute('aria-busy', 'false');
  }
}

if (!customElements.get('blog-filter')) customElements.define('blog-filter', BlogFilter);
