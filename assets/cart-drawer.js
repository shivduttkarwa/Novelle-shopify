import { announcePanel, lockBodyScroll, onOtherPanelOpen, restoreFocus, unlockBodyScrollAfter } from 'global';
import { addVariant, isBusy, setLineQuantity } from 'cart';
import { rollQty } from 'cart-fly';
import { adoptSectionStyle, initDragRail, recallFocus, rememberFocus, sectionMarkup } from 'cart-dom';

const FOCUSABLE =
  'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const CONTROLS = ['qty-plus', 'qty-minus', 'drawer-item-remove'];
let keepOpen = false;

class CartDrawer extends HTMLElement {
  connectedCallback() {
    this.panel = this.querySelector('[data-cart-drawer]');
    this.overlay = this.querySelector('[data-cart-overlay]');
    if (!this.panel) return;
    this.controller = new AbortController();
    const { signal } = this.controller;
    const on = (target, type, handler, options = {}) => target.addEventListener(type, handler, { signal, ...options });
    this.targets = new Map();
    this.terms = false;

    document.querySelectorAll('[data-cart-trigger]').forEach((trigger) => {
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-controls', this.panel.id);
    });

    on(document, 'click', (event) => {
      const trigger = event.target.closest?.('[data-cart-trigger]');
      if (!trigger || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      this.open(trigger);
    });
    on(document, 'theme:cart-open', (event) => {
      event.preventDefault();
      this.open();
    });
    on(document, 'theme:cart-updated', (event) => this.onUpdated(event.detail));
    on(document, 'keydown', (event) => {
      if (event.key === 'Escape' && this.isOpen) this.close();
    });
    on(this, 'click', (event) => this.onClick(event));
    on(this, 'change', (event) => {
      if (!event.target.matches('[data-cart-terms]')) return;
      this.terms = event.target.checked;
      this.syncTerms();
    });
    on(this.panel, 'keydown', (event) => this.trap(event));
    onOtherPanelOpen('cart', () => this.isOpen && this.close(), signal);

    on(document, 'shopify:section:select', (event) => {
      if (event.detail?.sectionId !== this.dataset.cartSection) return;
      keepOpen = true;
      this.open();
    });
    on(document, 'shopify:section:deselect', (event) => {
      if (event.detail?.sectionId !== this.dataset.cartSection) return;
      keepOpen = false;
      this.close();
    });

    initDragRail(this, '.upsell-rail', signal);
    if (keepOpen && window.Shopify?.designMode) this.open();

    const warm = () => this.warm();
    if ('requestIdleCallback' in window) window.requestIdleCallback(warm, { timeout: 2500 });
    else window.setTimeout(warm, 1500);
  }

  disconnectedCallback() {
    this.controller?.abort();
    if (this.isOpen) unlockBodyScrollAfter(null);
  }

  get isOpen() {
    return Boolean(this.panel?.classList.contains('is-open'));
  }

  warm() {
    this.querySelectorAll('img[loading="lazy"]').forEach((img) => {
      img.loading = 'eager';
    });
  }

  setOrigin(trigger) {
    const source = trigger?.matches?.('[data-cart-trigger]') ? trigger : document.querySelector('[data-cart-trigger]');
    const rect = source?.getBoundingClientRect();
    if (!rect || (!rect.width && !rect.height)) return;
    const box = this.panel.getBoundingClientRect();
    this.panel.style.setProperty('--cart-origin-x', `${rect.left + rect.width / 2 - box.left}px`);
    this.panel.style.setProperty('--cart-origin-y', `${rect.top + rect.height / 2 - box.top}px`);
  }

  open(trigger) {
    if (this.isOpen) return;
    this.lastTrigger = trigger || document.activeElement;
    this.warm();
    this.setOrigin(trigger);
    announcePanel('cart');
    lockBodyScroll();
    this.panel.classList.add('is-open');
    this.overlay?.classList.add('is-open');
    this.panel.setAttribute('aria-hidden', 'false');
    this.panel.removeAttribute('inert');
    window.setTimeout(() => this.panel.querySelector(FOCUSABLE)?.focus(), 50);
    this.querySelector('s-view-event')?.dispatchViewEvent?.();
  }

  close() {
    if (!this.isOpen) return;
    this.panel.classList.remove('is-open');
    this.overlay?.classList.remove('is-open');
    this.panel.setAttribute('aria-hidden', 'true');
    this.panel.setAttribute('inert', '');
    unlockBodyScrollAfter(this.panel, 600);
    if (this.lastTrigger) {
      restoreFocus(this.lastTrigger);
      this.lastTrigger = null;
    }
  }

  trap(event) {
    if (event.key !== 'Tab') return;
    const items = [...this.panel.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  onClick(event) {
    const { target } = event;
    if (target === this.overlay || target.closest('[data-cart-close]')) {
      this.close();
      return;
    }
    const line = target.closest('[data-line-key]');
    if (line && target.closest('[data-line-remove]')) {
      event.preventDefault();
      this.setLine(line, 0);
      return;
    }
    const stepButton = line && target.closest('.qty-plus, .qty-minus');
    if (stepButton) {
      const key = line.dataset.lineKey;
      const base = this.targets.has(key) ? this.targets.get(key) : parseInt(line.querySelector('.qty-num')?.textContent, 10) || 1;
      this.setLine(line, Math.max(0, base + (stepButton.classList.contains('qty-plus') ? 1 : -1)));
      return;
    }
    const add = target.closest('[data-upsell-add]');
    if (add) {
      if (add.getAttribute('aria-disabled') === 'true') return;
      add.setAttribute('aria-disabled', 'true');
      this.showNotice('');
      this.reveal = add.dataset.upsellAdd;
      addVariant(add.dataset.upsellAdd, 1, { source: this, context: 'dialog' }).catch((error) => {
        this.reveal = null;
        add.removeAttribute('aria-disabled');
        this.showNotice(error.message);
      });
      return;
    }
    if (target.closest('[data-checkout].is-locked')) {
      event.preventDefault();
      this.nudgeTerms();
    }
  }

  setLine(line, quantity) {
    const key = line.dataset.lineKey;
    this.targets.set(key, quantity);
    rollQty(line.querySelector('.qty-num'), quantity);
    this.showNotice('');
    setLineQuantity(key, quantity, { source: this, context: 'dialog' })
      .catch((error) => this.showNotice(error.message))
      .finally(() => {
        if (!isBusy()) this.targets.clear();
      });
  }

  showNotice(text) {
    const notice = this.querySelector('[data-drawer-notice]');
    if (!notice) return;
    notice.hidden = !text;
    notice.classList.toggle('is-error', Boolean(text));
    window.requestAnimationFrame(() => {
      notice.textContent = text || '';
    });
  }

  syncTerms() {
    const box = this.querySelector('[data-cart-terms]');
    const checkout = this.querySelector('[data-checkout]');
    if (!box || !checkout) return;
    box.checked = this.terms;
    checkout.classList.toggle('is-locked', !this.terms);
    checkout.setAttribute('aria-disabled', String(!this.terms));
  }

  nudgeTerms() {
    const label = this.querySelector('.drawer-terms');
    if (!label) return;
    label.classList.remove('is-nudge');
    void label.offsetWidth;
    label.classList.add('is-nudge');
    label.querySelector('[data-cart-terms]')?.focus();
  }

  async onUpdated(detail) {
    if (isBusy()) return;
    this.targets.clear();
    const ticket = (this.ticket = (this.ticket || 0) + 1);
    const html = await sectionMarkup(detail, this.dataset.cartSection);
    if (html && ticket === this.ticket && !isBusy()) this.render(html);
  }

  render(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const memo = rememberFocus(this.panel, CONTROLS);
    this.querySelectorAll('[data-drawer-part]').forEach((part) => {
      const next = doc.querySelector(`[data-drawer-part="${part.dataset.drawerPart}"]`);
      if (next) part.replaceChildren(...next.childNodes);
    });
    const payload = doc.querySelector('s-view-event')?.getAttribute('view-event-payload');
    if (payload) this.querySelector('s-view-event')?.setAttribute('view-event-payload', payload);
    adoptSectionStyle(this, doc);
    this.syncTerms();
    if (this.isOpen) this.warm();
    recallFocus(this.panel, memo, this.panel.querySelector('[data-cart-close]'));
    if (this.reveal) this.revealLine(this.reveal);
  }

  revealLine(variantId) {
    const line = [...this.querySelectorAll('[data-line-key]')].find((el) => el.dataset.lineKey.startsWith(`${variantId}:`));
    const body = line?.closest('.drawer-body');
    if (!body) return;
    this.reveal = null;
    const top = line.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 8;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    body.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
    line.classList.add('is-new');
    line.addEventListener('animationend', () => line.classList.remove('is-new'), { once: true });
    line.querySelector('.drawer-item-name a')?.focus({ preventScroll: true });
  }
}

if (!customElements.get('cart-drawer')) customElements.define('cart-drawer', CartDrawer);
