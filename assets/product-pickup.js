class PickupAvailability extends HTMLElement {
  connectedCallback() {
    if (this.hidden || !this.dataset.variantId) return;
    this.controller = new AbortController();
    this.load();
  }

  disconnectedCallback() {
    this.controller?.abort();
  }

  async load() {
    const root = window.Shopify?.routes?.root || '/';
    try {
      const response = await fetch(`${root}variants/${this.dataset.variantId}/?section_id=product-pickup`, {
        signal: this.controller.signal,
      });
      if (!response.ok) return;
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const content = doc.querySelector('[data-pickup-content]');
      if (!content) {
        this.replaceChildren();
        return;
      }
      const nodes = [document.importNode(content, true)];
      const style = doc.querySelector('style[data-section-stylesheet]');
      if (style) nodes.unshift(document.importNode(style, true));
      this.replaceChildren(...nodes);
      this.bind();
    } catch (error) {
      if (error.name !== 'AbortError') console.error(error);
    }
  }

  bind() {
    const { signal } = this.controller;
    const dialog = this.querySelector('[data-pickup-dialog]');
    const opener = this.querySelector('[data-pickup-open]');
    const title = this.querySelector('[data-pickup-product-title]');
    const variantTitle = this.querySelector('[data-pickup-variant-title]');
    if (title) title.textContent = this.dataset.productTitle || '';
    if (variantTitle && this.dataset.defaultVariant === 'true') variantTitle.hidden = true;
    if (!dialog || !opener) return;

    opener.addEventListener('click', () => dialog.showModal(), { signal });
    this.querySelector('[data-pickup-close]')?.addEventListener('click', () => dialog.close(), { signal });
    dialog.addEventListener(
      'click',
      (event) => {
        if (event.target === dialog) dialog.close();
      },
      { signal }
    );
    dialog.addEventListener('close', () => opener.focus({ preventScroll: true }), { signal });
  }
}

if (!customElements.get('pickup-availability')) customElements.define('pickup-availability', PickupAvailability);
