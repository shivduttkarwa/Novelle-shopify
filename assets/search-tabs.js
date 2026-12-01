class SearchTabs extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    this.addEventListener(
      'click',
      (event) => {
        const tab = event.target.closest('[data-filter]');
        if (tab && this.contains(tab)) this.select(tab);
      },
      { signal: this.controller.signal }
    );
  }

  disconnectedCallback() {
    this.controller?.abort();
  }

  select(tab) {
    const filter = tab.dataset.filter;
    this.querySelectorAll('[data-filter]').forEach((button) => {
      const active = button === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    const scope = this.closest('[data-shop-body]') || this.parentElement;
    scope.querySelectorAll('[data-search-grid] > [data-type]').forEach((card) => {
      card.hidden = filter !== 'all' && card.dataset.type !== filter;
    });
    const pagination = scope.querySelector('[data-pagination]');
    if (pagination) pagination.hidden = filter !== 'all';
    window.ScrollTrigger?.refresh();
  }
}

if (!customElements.get('search-tabs')) customElements.define('search-tabs', SearchTabs);
