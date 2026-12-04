import { addVariant, quantityOf, setVariantQuantity } from 'cart';
import { flyFromCart, rollQty } from 'cart-fly';

const HOVER_IMAGE = '.lp-img--hover, .best-img--hover';

const showWhenDecoded = (image) => {
  if (!image.naturalWidth) return;
  image
    .decode()
    .catch(() => {})
    .then(() => image.classList.add('is-loaded'));
};

// Chrome won't lazy-load the clipped hover image until it is revealed, so load it as the card nears the screen.
const nearScreen = new IntersectionObserver(
  (entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      nearScreen.unobserve(target);
      target.querySelectorAll('img[loading="lazy"]').forEach((image) => {
        image.loading = 'eager';
      });
    });
  },
  { rootMargin: '50% 0px' }
);

class CardActions extends HTMLElement {
  connectedCallback() {
    this.media = this.closest('.lp-card, .best-card')?.querySelector('.card-media-wrap');
    if (this.media?.querySelector(HOVER_IMAGE)) nearScreen.observe(this.media);
    this.variantId = this.dataset.variantId;
    this.form = this.querySelector('form');
    this.wrap = this.querySelector('.card-atc-wrap');
    this.number = this.querySelector('.qty-num');
    this.viewCart = this.querySelector('[data-view-cart]');
    this.message = this.querySelector('[data-card-message]');
    if (!this.variantId || !this.form || !this.wrap) return;

    this.controller = new AbortController();
    const { signal } = this.controller;
    this.target = quantityOf(this.variantId);
    this.render(this.target, false);

    this.form.addEventListener(
      'submit',
      (event) => {
        event.preventDefault();
        this.add();
      },
      { signal }
    );
    this.querySelector('.qty-plus')?.addEventListener('click', () => this.step(1), { signal });
    this.querySelector('.qty-minus')?.addEventListener('click', () => this.step(-1), { signal });
    document.addEventListener(
      'theme:cart-updated',
      () => {
        if (this.busy) return;
        this.target = quantityOf(this.variantId);
        this.render(this.target);
      },
      { signal }
    );
  }

  disconnectedCallback() {
    if (this.media) nearScreen.unobserve(this.media);
    this.controller?.abort();
  }

  render(quantity, animate = true) {
    const added = quantity > 0;
    this.wrap.classList.toggle('is-added', added);
    this.viewCart?.classList.toggle('is-active', added);
    if (!this.number) return;
    const value = Math.max(1, quantity);
    if (animate) rollQty(this.number, value);
    else this.number.textContent = String(value);
  }

  showMessage(text) {
    if (!this.message) return;
    this.message.textContent = text || '';
    this.message.hidden = !text;
  }

  async add() {
    this.busy = true;
    this.showMessage('');
    this.target = Math.max(1, this.target + 1);
    this.render(this.target);
    try {
      await addVariant(this.variantId, 1, { source: this, context: 'product' });
    } catch (error) {
      this.showMessage(error.message);
    } finally {
      this.busy = false;
      this.target = quantityOf(this.variantId);
      this.render(this.target);
    }
  }

  async step(delta) {
    this.busy = true;
    this.showMessage('');
    const base = this.target;
    this.target = Math.max(0, base + delta);
    if (this.target <= 0 && base > 0) flyFromCart(this.wrap);
    this.render(this.target);
    try {
      await setVariantQuantity(this.variantId, this.target, { source: this, context: 'product' });
    } catch (error) {
      this.showMessage(error.message);
    } finally {
      this.busy = false;
      this.target = quantityOf(this.variantId);
      this.render(this.target);
    }
  }
}

if (!customElements.get('card-actions')) customElements.define('card-actions', CardActions);

if (!window.themeCardHoverImages) {
  window.themeCardHoverImages = true;
  document.addEventListener(
    'load',
    (event) => {
      if (event.target.matches?.(HOVER_IMAGE)) showWhenDecoded(event.target);
    },
    { capture: true }
  );
  document.querySelectorAll(HOVER_IMAGE).forEach(showWhenDecoded);
}

if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches && !window.themeCardDots) {
  window.themeCardDots = true;
  document.addEventListener(
    'scroll',
    (event) => {
      const track = event.target;
      if (!track.classList?.contains('lp-track')) return;
      const dots = track.closest('.lp-media')?.querySelectorAll('.lp-dot');
      if (!dots?.length) return;
      const index = Math.round(track.scrollLeft / track.clientWidth);
      dots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
    },
    { capture: true, passive: true }
  );
}
