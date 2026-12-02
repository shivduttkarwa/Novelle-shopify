import { ready } from 'storefront-events';

const STICKY_CLASS = 'has-pdp-stickybar';

function readPayload(root) {
  try {
    return JSON.parse(root?.querySelector('s-view-event')?.getAttribute('view-event-payload') || 'null');
  } catch (error) {
    return null;
  }
}

class ProductPage extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;

    this.addEventListener(
      'change',
      (event) => {
        const target = event.target;
        if (target.closest('[data-variant-picker]') || target.name === 'selling_plan') this.refresh(target);
      },
      { signal }
    );

    this.addEventListener(
      'click',
      (event) => {
        const sticky = event.target.closest('[data-pdp-sticky-add]');
        if (!sticky) return;
        document.getElementById(sticky.dataset.formId)?.querySelector('[data-pdp-add]')?.click();
      },
      { signal }
    );

    document.addEventListener('shopify:inspector:activate', () => this.toggleInspecting(true), { signal });
    document.addEventListener('shopify:inspector:deactivate', () => this.toggleInspecting(false), { signal });

    this.setupSticky();
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.request?.abort();
    this.stickyObserver?.disconnect();
    if (this.ownsSticky) document.documentElement.classList.remove(STICKY_CLASS);
  }

  selectedValueIds() {
    const picker = this.querySelector('[data-variant-picker]');
    if (!picker) return [];
    return [...picker.querySelectorAll('.pdp-option')]
      .map((group) => {
        const radio = group.querySelector('input:checked');
        if (radio) return radio.dataset.optionValueId;
        return group.querySelector('select')?.selectedOptions[0]?.dataset.optionValueId;
      })
      .filter(Boolean);
  }

  selectedOptions() {
    const picker = this.querySelector('[data-variant-picker]');
    if (!picker) return [];
    return [...picker.querySelectorAll('.pdp-option')]
      .map((group) => {
        const radio = group.querySelector('input:checked');
        const value = radio ? radio.value : group.querySelector('select')?.value;
        return value ? { name: group.dataset.optionName, value } : null;
      })
      .filter(Boolean);
  }

  announceSelect() {
    const payload = readPayload(this);
    const selectedOptions = this.selectedOptions();
    const state = { deferred: null, settle: null };
    if (payload?.product && selectedOptions.length) {
      const { id, title, handle } = payload.product;
      ready.then((module) => {
        if (!module?.ProductSelectEvent) return;
        state.deferred = module.ProductSelectEvent.createPromise();
        state.deferred.promise.catch(() => {});
        this.dispatchEvent(new module.ProductSelectEvent({ product: { id, title, handle }, selectedOptions, promise: state.deferred.promise }));
        state.settle?.();
      });
    }
    const settle = (fn) => {
      state.settle = () => fn(state.deferred);
      if (state.deferred) state.settle();
    };
    return {
      resolve: (variant) => settle((deferred) => deferred.resolve({ variant })),
      reject: (error) => settle((deferred) => deferred.reject(error)),
    };
  }

  async refresh(input) {
    const fromPicker = Boolean(input.closest('[data-variant-picker]'));
    const ids = this.selectedValueIds();
    const params = new URLSearchParams({ section_id: this.dataset.sectionId });
    if (ids.length) params.set('option_values', ids.join(','));
    const plan = this.querySelector('input[name="selling_plan"]:checked')?.value;
    if (plan) params.set('selling_plan', plan);

    const option = input.tagName === 'SELECT' ? input.selectedOptions[0] : input;
    const productUrl = option?.dataset.productUrl;
    if (productUrl && productUrl !== this.dataset.productUrl) {
      params.delete('section_id');
      window.location.assign(`${productUrl}?${params}`);
      return;
    }

    this.request?.abort();
    const request = new AbortController();
    this.request = request;
    this.setAttribute('aria-busy', 'true');
    const selection = fromPicker ? this.announceSelect() : null;

    try {
      const response = await fetch(`${this.dataset.productUrl}?${params}`, { signal: request.signal });
      if (!response.ok) throw new Error(response.statusText);
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const next = doc.querySelector(`product-page[data-section-id="${this.dataset.sectionId}"]`);
      if (!next) throw new Error('Missing product section');
      this.swap(next, input.id);
      selection?.resolve(readPayload(next)?.product?.selectedVariant || null);
    } catch (error) {
      selection?.reject(error);
      if (error.name !== 'AbortError') console.error(error);
    } finally {
      if (this.request === request) this.removeAttribute('aria-busy');
    }
  }

  swap(next, focusId) {
    next.querySelectorAll('[data-pdp-swap][id]').forEach((fresh) => {
      const current = document.getElementById(fresh.id);
      if (current && this.contains(current)) current.replaceWith(document.importNode(fresh, true));
    });

    if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });

    const variantId = next.dataset.variantId;
    this.dataset.variantId = variantId;
    this.dataset.mediaId = next.dataset.mediaId;
    if (variantId && this.dataset.updateUrl !== 'false') {
      const url = new URL(this.dataset.productUrl, window.location.origin);
      url.searchParams.set('variant', variantId);
      const plan = this.querySelector('input[name="selling_plan"]:checked')?.value;
      if (plan) url.searchParams.set('selling_plan', plan);
      window.history.replaceState(window.history.state, '', url.toString());
    }

    this.announce();
    this.setupSticky();
    this.dispatchEvent(
      new CustomEvent('pdp:variant-change', {
        bubbles: true,
        detail: { variantId, mediaId: next.dataset.mediaId },
      })
    );
  }

  announce() {
    const status = this.querySelector('[data-pdp-status]');
    if (!status) return;
    const price = this.querySelector('.pdp-price-wrap, .pdp-buybox-price');
    const stock = this.querySelector('.pdp-stock, .pdp-buybox-stock:not([hidden]), .pdp-atc-row > .btn[disabled]');
    const clean = (node) => (node ? node.textContent.replace(/\s+/g, ' ').trim() : '');
    status.textContent = [clean(price), clean(stock)].filter(Boolean).join('. ');
  }

  setupSticky() {
    this.stickyObserver?.disconnect();
    const bar = this.querySelector('[data-pdp-stickybar]');
    if (!bar) return;
    this.ownsSticky = true;
    const form = document.getElementById(this.dataset.formId);
    const live = Boolean(form && bar.dataset.available === 'true');
    document.documentElement.classList.toggle(STICKY_CLASS, live);
    if (!live) {
      this.showSticky(bar, false);
      return;
    }

    const actions = form.querySelector('.pdp-actions') || form;
    const tail = document.querySelector('[data-pdp-tail="related"]') || document.querySelector('[data-pdp-tail]');
    const edge = window.innerHeight * 0.88;
    const box = actions.getBoundingClientRect();
    this.actionsInView = box.bottom > 0 && box.top < edge;
    if (tail) this.pastTail = tail.getBoundingClientRect().top < edge;
    this.updateSticky();
    if (!('IntersectionObserver' in window)) return;
    this.stickyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target === tail) this.pastTail = entry.isIntersecting || entry.boundingClientRect.top < 0;
          else this.actionsInView = entry.isIntersecting;
        });
        this.updateSticky();
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0 }
    );
    this.stickyObserver.observe(actions);
    if (tail) this.stickyObserver.observe(tail);
  }

  updateSticky() {
    const bar = this.querySelector('[data-pdp-stickybar]');
    if (bar) this.showSticky(bar, !this.actionsInView && !this.pastTail);
  }

  showSticky(bar, visible) {
    bar.classList.toggle('is-visible', visible);
    bar.toggleAttribute('inert', !visible);
  }

  toggleInspecting(active) {
    this.querySelector('[data-pdp-stickybar]')?.classList.toggle('is-inspecting', active);
  }
}

if (!customElements.get('product-page')) customElements.define('product-page', ProductPage);
