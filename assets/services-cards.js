class ServicesCards extends HTMLElement {
  connectedCallback() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.matchMedia('(hover: hover)').matches) return;

    this.controller = new AbortController();
    const { signal } = this.controller;

    this.querySelectorAll('.svc-card-link').forEach((card) => {
      const images = card.querySelectorAll('.svc-photo img');
      if (!images.length) return;

      card.addEventListener(
        'mouseenter',
        () => {
          images.forEach((image) => {
            image.style.transform = `rotate(${Math.random() * 30 - 15}deg)`;
          });
        },
        { signal }
      );

      card.addEventListener(
        'mouseleave',
        () => {
          images.forEach((image) => {
            image.style.transform = 'rotate(0deg)';
          });
        },
        { signal }
      );
    });
  }

  disconnectedCallback() {
    this.controller?.abort();
  }
}

if (!customElements.get('services-cards')) customElements.define('services-cards', ServicesCards);
