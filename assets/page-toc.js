class PageDoc extends HTMLElement {
  connectedCallback() {
    const toc = this.querySelector('[data-toc]');
    const entry = this.querySelector('.page-entry');
    const list = toc && toc.querySelector('.doc-toc-list');
    const heads = entry ? [...entry.querySelectorAll('h2')] : [];
    if (!list || heads.length < 2) return;

    this.controller = new AbortController();
    const { signal } = this.controller;

    heads.forEach((head, i) => {
      if (!head.id) {
        const slug = head.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        head.id = `section-${i + 1}-${slug}`;
      }
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = `#${head.id}`;
      link.textContent = head.textContent.trim();
      item.appendChild(link);
      list.appendChild(item);
    });

    toc.removeAttribute('hidden');
    this.classList.add('has-toc');

    list.addEventListener(
      'click',
      (event) => {
        const link = event.target.closest('a');
        if (!link) return;
        const target = document.getElementById(link.getAttribute('href').slice(1));
        if (!target) return;
        event.preventDefault();
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', link.getAttribute('href'));
      },
      { signal }
    );

    if ('IntersectionObserver' in window) {
      this.spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((item) => {
            if (!item.isIntersecting) return;
            const index = heads.indexOf(item.target);
            [...list.children].forEach((li, i) => li.classList.toggle('is-active', i === index));
          });
        },
        { rootMargin: '-15% 0px -70% 0px' }
      );
      heads.forEach((head) => this.spy.observe(head));
    }
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.spy?.disconnect();
  }
}

if (!customElements.get('page-doc')) customElements.define('page-doc', PageDoc);
