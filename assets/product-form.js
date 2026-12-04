import { addVariant, quantityOf, setVariantQuantity } from 'cart';
import { flyFromCart, rollQty } from 'cart-fly';

class PdpBuyForm extends HTMLElement {
  connectedCallback() {
    this.form = this.querySelector('form');
    this.variantId = this.dataset.variantId;
    this.wrap = this.querySelector('.pdp-atc-wrap');
    this.input = this.querySelector('.pdp-qty-num');
    this.viewCart = this.querySelector('[data-pdp-view-cart]');
    this.message = this.querySelector('[data-pdp-message]');
    this.setupRecipient();
    if (!this.form || !this.variantId || !this.wrap) return;

    this.controller = new AbortController();
    const { signal } = this.controller;
    this.target = quantityOf(this.variantId);
    this.render();

    this.form.addEventListener('submit', (event) => this.onSubmit(event), { signal });
    this.querySelectorAll('[data-qty-step]').forEach((button) => {
      button.addEventListener('click', () => this.step(Number(button.dataset.qtyStep)), { signal });
    });
    this.input?.addEventListener('change', () => this.onInput(), { signal });
    document.addEventListener(
      'theme:cart-updated',
      () => {
        if (this.busy) return;
        this.target = quantityOf(this.variantId);
        this.render();
      },
      { signal }
    );
  }

  disconnectedCallback() {
    this.controller?.abort();
  }

  get inCart() {
    return this.target > 0;
  }

  get min() {
    return Number(this.input?.min) || 1;
  }

  get max() {
    return Number(this.input?.max) || Infinity;
  }

  get stepSize() {
    return Number(this.input?.step) || 1;
  }

  render() {
    this.wrap.classList.toggle('is-added', this.inCart);
    this.viewCart?.classList.toggle('is-active', this.inCart);
    if (this.input && this.inCart) rollQty(this.input, this.target);
  }

  resetInput() {
    if (!this.inCart && this.input) this.input.value = String(this.min);
  }

  showMessage(text) {
    if (this.message) this.message.textContent = text || '';
  }

  lineDetails() {
    const data = new FormData(this.form);
    const properties = {};
    for (const [name, value] of data.entries()) {
      const match = /^properties\[(.+)\]$/.exec(name);
      if (match && typeof value === 'string' && value !== '') properties[match[1]] = value;
    }
    const keys = Object.keys(properties).filter((key) => key !== '__shopify_offset');
    return {
      properties: keys.length ? properties : undefined,
      sellingPlan: data.get('selling_plan') || undefined,
    };
  }

  async onSubmit(event) {
    event.preventDefault();
    if (this.busy) return;

    const quantity = this.inCart ? this.stepSize : Math.max(this.min, parseInt(this.input?.value, 10) || this.min);
    const submitter = event.submitter;
    const { properties, sellingPlan } = this.lineDetails();
    this.busy = true;
    this.showMessage('');
    submitter?.setAttribute('aria-busy', 'true');
    const hadFocus = Boolean(submitter) && document.activeElement === submitter;
    this.target += quantity;
    this.render();
    if (hadFocus && this.inCart) this.querySelector('.pdp-qty-plus')?.focus();

    try {
      await addVariant(this.variantId, quantity, { source: this, context: 'product', properties, sellingPlan });
    } catch (error) {
      this.showMessage(error.message);
    } finally {
      this.busy = false;
      submitter?.removeAttribute('aria-busy');
      this.target = quantityOf(this.variantId);
      this.render();
      this.resetInput();
    }
  }

  clamp(value) {
    return Math.min(this.max, Math.max(this.min, value));
  }

  step(delta) {
    if (!this.input) return;
    if (!this.inCart) {
      const current = parseInt(this.input.value, 10) || this.min;
      this.input.value = String(this.clamp(current + delta * this.stepSize));
      return;
    }
    this.setCartQuantity(Math.max(0, this.target + delta * this.stepSize));
  }

  onInput() {
    const value = parseInt(this.input.value, 10);
    if (!this.inCart) {
      this.input.value = String(this.clamp(Number.isFinite(value) ? value : this.min));
      return;
    }
    this.setCartQuantity(Math.max(0, Number.isFinite(value) ? value : this.target));
  }

  async setCartQuantity(quantity) {
    const base = this.target;
    this.busy = true;
    this.showMessage('');
    if (quantity <= 0 && base > 0) flyFromCart(this.wrap.querySelector('.pdp-qty') || this);
    this.target = quantity;
    this.render();
    try {
      await setVariantQuantity(this.variantId, quantity, { source: this, context: 'product' });
    } catch (error) {
      this.showMessage(error.message);
    } finally {
      this.busy = false;
      this.target = quantityOf(this.variantId);
      this.render();
      this.resetInput();
    }
  }

  setupRecipient() {
    const box = this.querySelector('[data-pdp-recipient]');
    if (!box) return;
    const check = box.querySelector('input[type="checkbox"]');
    const fields = box.querySelector('[data-recipient-fields]');
    const offset = box.querySelector('[data-recipient-offset]');
    if (offset) offset.value = String(new Date().getTimezoneOffset());
    const sync = () => {
      if (fields && check) fields.disabled = !check.checked;
    };
    check?.addEventListener('change', sync);
    sync();
  }
}

if (!customElements.get('pdp-buy-form')) customElements.define('pdp-buy-form', PdpBuyForm);
