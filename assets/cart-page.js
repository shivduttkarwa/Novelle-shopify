import { isBusy, setLineQuantity, updateNote } from 'cart';
import { adoptSectionStyle, recallFocus, rememberFocus, sectionMarkup } from 'cart-dom';

const CONTROLS = ['cart-qty-minus', 'cart-qty-plus', 'cart-qty-input', 'cart-remove'];

class CartPage extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;

    this.addEventListener('click', (event) => this.onClick(event), { signal });
    this.addEventListener('change', (event) => {
      if (event.target.matches('.cart-qty-input')) this.commit(event.target, true);
    }, { signal });
    this.addEventListener('input', (event) => this.onInput(event), { signal });
    this.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Enter' || !event.target.matches('.cart-qty-input')) return;
        event.preventDefault();
        this.commit(event.target, true);
      },
      { signal }
    );
    this.addEventListener(
      'submit',
      (event) => {
        if (event.submitter?.name === 'checkout') return;
        event.preventDefault();
        this.querySelectorAll('.cart-qty-input').forEach((input) => {
          if (input.value !== input.defaultValue) this.commit(input, true);
        });
      },
      { signal }
    );
    document.addEventListener('theme:cart-updated', (event) => this.onUpdated(event.detail), { signal });
  }

  disconnectedCallback() {
    this.controller?.abort();
    window.clearTimeout(this.noteTimer);
    window.clearTimeout(this.errorTimer);
  }

  onClick(event) {
    const row = event.target.closest('[data-line-key]');
    const input = row?.querySelector('.cart-qty-input');
    if (!row || !input) return;
    if (event.target.closest('[data-line-remove]')) {
      event.preventDefault();
      input.value = '0';
      this.send(row, 0, true);
      return;
    }
    const button = event.target.closest('.cart-qty-minus, .cart-qty-plus');
    if (!button) return;
    event.preventDefault();
    const value = parseInt(input.value, 10) || 0;
    const step = parseInt(input.step, 10) || 1;
    if (button.classList.contains('cart-qty-minus')) {
      if (value > (parseInt(input.min, 10) || 1)) {
        input.value = String(value - step);
        this.commit(input, true);
      }
    } else if (value < (parseInt(input.max, 10) || 999)) {
      input.value = String(value + step);
      this.commit(input, true);
    }
  }

  onInput(event) {
    const field = event.target;
    if (field.matches('.cart-qty-input')) this.commit(field, false);
    if (!field.matches('[data-cart-note]')) return;
    window.clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => {
      updateNote(field.value, { source: this }).catch(() => this.showError());
    }, 600);
  }

  commit(input, immediate) {
    const row = input.closest('[data-line-key]');
    if (!row) return;
    let quantity = parseInt(input.value, 10);
    const min = parseInt(input.min, 10);
    const max = parseInt(input.max, 10);
    if (!Number.isFinite(quantity)) {
      if (!immediate) return;
      quantity = Number.isFinite(min) ? min : 1;
    }
    if (Number.isFinite(min) && quantity < min) quantity = min;
    if (Number.isFinite(max) && max > 0 && quantity > max) quantity = max;
    input.value = String(quantity);
    this.send(row, quantity, immediate);
  }

  send(row, quantity, immediate) {
    row.classList.add('is-updating');
    setLineQuantity(row.dataset.lineKey, quantity, { source: this, context: 'cart', immediate })
      .catch((error) => this.showError(error.message))
      .finally(() => row.isConnected && row.classList.remove('is-updating'));
  }

  showError(message) {
    const hero = this.querySelector('.cart-hero-inner');
    if (!hero) return;
    let notice = hero.querySelector('.cart-live-error');
    if (!notice) {
      notice = document.createElement('div');
      notice.className = 'cart-live-error';
      notice.setAttribute('role', 'status');
      notice.setAttribute('aria-live', 'polite');
      hero.appendChild(notice);
    }
    let fallback = '';
    try {
      fallback = JSON.parse(this.querySelector('[data-cart-strings]')?.textContent || '{}').error || '';
    } catch (error) {
      fallback = '';
    }
    notice.textContent = message || fallback;
    notice.classList.add('is-visible');
    window.clearTimeout(this.errorTimer);
    this.errorTimer = window.setTimeout(() => notice.classList.remove('is-visible'), 2200);
  }

  async onUpdated(detail) {
    if (isBusy()) return;
    const ticket = (this.ticket = (this.ticket || 0) + 1);
    const html = await sectionMarkup(detail, this.dataset.cartSection);
    if (html && ticket === this.ticket && !isBusy()) this.render(html);
  }

  render(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const next = doc.querySelector('[data-cart-page]');
    const current = this.querySelector('[data-cart-page]');
    if (!next || !current) return;

    const memo = rememberFocus(this, CONTROLS);
    const note = this.querySelector('[data-cart-note]')?.value;
    current.classList.add('is-live');
    current.replaceChildren(...next.childNodes);
    const nextNote = this.querySelector('[data-cart-note]');
    if (nextNote && note !== undefined) nextNote.value = note;
    adoptSectionStyle(this, doc);
    recallFocus(this, memo, this.querySelector('.cart-title'));
  }
}

if (!customElements.get('cart-page')) customElements.define('cart-page', CartPage);
