class PdpAccordion extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;

    this.panels = [...this.querySelectorAll('[data-acc]')]
      .map((acc) => ({ acc, trigger: acc.querySelector('[data-acc-trigger]'), body: acc.querySelector('[data-acc-body]') }))
      .filter((panel) => panel.trigger && panel.body);

    this.panels.forEach((panel) => {
      const open = this.isOpen(panel);
      panel.body.style.maxHeight = open ? 'none' : '0px';
      panel.body.toggleAttribute('inert', !open);

      panel.body.addEventListener(
        'transitionend',
        (event) => {
          if (event.target === panel.body && event.propertyName === 'max-height' && this.isOpen(panel)) {
            panel.body.style.maxHeight = 'none';
          }
        },
        { signal }
      );

      panel.trigger.addEventListener(
        'click',
        () => {
          const wasOpen = this.isOpen(panel);
          this.panels.forEach((other) => {
            if (other !== panel) this.close(other);
          });
          if (wasOpen) this.close(panel);
          else this.open(panel);
        },
        { signal }
      );

      panel.acc.addEventListener('shopify:block:select', () => this.open(panel), { signal });
    });
  }

  disconnectedCallback() {
    this.controller?.abort();
  }

  isOpen(panel) {
    return panel.body.classList.contains('is-open');
  }

  close(panel) {
    if (!this.isOpen(panel)) return;
    panel.body.style.maxHeight = `${panel.body.scrollHeight}px`;
    void panel.body.offsetHeight;
    panel.body.classList.remove('is-open');
    panel.trigger.classList.remove('is-open');
    panel.trigger.setAttribute('aria-expanded', 'false');
    panel.body.style.maxHeight = '0px';
    panel.body.setAttribute('inert', '');
  }

  open(panel) {
    panel.body.removeAttribute('inert');
    panel.body.classList.add('is-open');
    panel.trigger.classList.add('is-open');
    panel.trigger.setAttribute('aria-expanded', 'true');
    panel.body.style.maxHeight = `${panel.body.scrollHeight}px`;
  }
}

if (!customElements.get('pdp-accordion')) customElements.define('pdp-accordion', PdpAccordion);
