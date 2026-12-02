import { initLoadMore, queueAutoLoad, loadMore } from 'collection-loadmore';
import { collectionUpdate } from 'storefront-events';
import { isolate, release } from 'global';

const COLS = ['2', '3', '4', '5', 'list'];
const COLS_KEY = 'theme-shop-cols';
const mobile = window.matchMedia('(max-width: 991.98px)');
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const readCols = () => {
  try {
    return localStorage.getItem(COLS_KEY);
  } catch (error) {
    return null;
  }
};

class CollectionPage extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;
    this.sectionId = this.dataset.section;
    this.form = this.querySelector('.shop-facets-form');
    this.layout = this.querySelector('.shop-layout');
    const stored = this.querySelector('.shop-cols') ? readCols() : null;
    this.cols = COLS.includes(stored) ? stored : this.layout?.dataset.defaultCols || '5';

    this.addEventListener('click', (event) => this.onClick(event), { signal });
    this.addEventListener('change', (event) => this.onChange(event), { signal });
    this.form?.addEventListener('submit', (event) => {
      event.preventDefault();
      this.render(this.formUrl());
    }, { signal });
    document.addEventListener('click', (event) => {
      if (!event.target.closest?.('[data-dropdown]')) this.closeDropdowns();
    }, { signal });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      const open = this.querySelector('[data-dropdown].is-open');
      if (open) {
        this.closeDropdowns();
        open.querySelector('[data-dropdown-trigger]')?.focus();
      } else if (this.classList.contains('is-filters-open')) {
        this.toggleFilters(false);
      }
    }, { signal });
    window.addEventListener('popstate', () => this.render(window.location.href, { push: false }), { signal });
    mobile.addEventListener('change', () => this.syncDrawer(), { signal });
    window.addEventListener('scroll', () => this.queueAutoLoad(), { passive: true, signal });

    this.syncCols();
    this.syncDrawer();
    this.initStagger();
    this.initLoadMore();
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.fetchController?.abort();
    this.observer?.disconnect();
    this.lock();
    document.body.classList.remove('shop-filters-lock');
  }

  get body() {
    return this.querySelector('[data-shop-body]');
  }

  get side() {
    return this.querySelector('[data-shop-side]');
  }

  onClick(event) {
    const trigger = event.target.closest('[data-dropdown-trigger]');
    if (trigger) {
      const dropdown = trigger.closest('[data-dropdown]');
      const wasOpen = dropdown.classList.contains('is-open');
      this.closeDropdowns();
      if (!wasOpen) {
        dropdown.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
      return;
    }

    const colsButton = event.target.closest('[data-cols]');
    if (colsButton && colsButton.tagName === 'BUTTON') {
      this.setCols(colsButton.dataset.cols);
      return;
    }

    if (event.target.closest('[data-filters-open]')) {
      this.toggleFilters(true);
      return;
    }
    if (event.target.closest('[data-filters-close]')) {
      this.toggleFilters(false);
      return;
    }

    if (event.target.closest('[data-loadmore-btn]')) {
      this.loadMore();
      return;
    }

    const link = event.target.closest('.active-tag, .shop-chips .clear-filters, [data-pagination] a');
    if (link && this.sameCollection(link.href)) {
      event.preventDefault();
      this.render(link.href, { scroll: !link.classList.contains('active-tag') });
    }
  }

  onChange(event) {
    const input = event.target;
    if (!input.form || input.form !== this.form) return;
    if (input.type === 'number') return;
    if (input.name === 'sort_by') this.closeDropdowns();
    window.clearTimeout(this.changeTimer);
    this.changeTimer = window.setTimeout(() => this.render(this.formUrl()), 250);
  }

  sameCollection(href) {
    const url = new URL(href, window.location.origin);
    return url.pathname === new URL(this.form.action, window.location.origin).pathname;
  }

  formUrl() {
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(this.form)) if (value !== '') params.append(key, value);
    const query = params.toString();
    return `${this.form.action}${query ? `?${query}` : ''}`;
  }

  closeDropdowns() {
    this.querySelectorAll('[data-dropdown].is-open').forEach((dropdown) => {
      dropdown.classList.remove('is-open');
      dropdown.querySelector('[data-dropdown-trigger]')?.setAttribute('aria-expanded', 'false');
    });
  }

  toggleFilters(open) {
    this.classList.toggle('is-filters-open', open);
    document.body.classList.toggle('shop-filters-lock', open);
    this.querySelectorAll('[data-filters-open]').forEach((button) => button.setAttribute('aria-expanded', String(open)));
    this.syncDrawer();
    if (open) {
      this.lastTrigger = document.activeElement;
      this.lock(true);
      this.side?.querySelector('[data-filters-close]')?.focus();
    } else {
      this.lock();
      this.lastTrigger?.focus?.();
    }
  }

  lock(on) {
    if (this.locked) release(this.locked);
    this.locked = on && this.side;
    if (this.locked) isolate(this.locked, [this.querySelector('.shop-side-backdrop')]);
  }

  syncDrawer() {
    if (!this.side) return;
    const hidden = mobile.matches && !this.classList.contains('is-filters-open');
    this.side.toggleAttribute('inert', hidden);
    if (!mobile.matches && this.classList.contains('is-filters-open')) {
      this.classList.remove('is-filters-open');
      document.body.classList.remove('shop-filters-lock');
      this.lock();
    }
  }

  setCols(value) {
    if (!COLS.includes(value)) return;
    this.cols = value;
    try {
      localStorage.setItem(COLS_KEY, value);
    } catch (error) {
      // Storage can be unavailable; the choice then lasts for this page only.
    }
    const grid = this.querySelector('.shop-grid');
    this.syncButtons();
    if (!grid || reduced()) {
      this.syncCols();
      return;
    }
    window.clearTimeout(this.colsTimer);
    grid.classList.add('is-loading');
    this.colsTimer = window.setTimeout(() => {
      this.syncCols();
      requestAnimationFrame(() => grid.classList.remove('is-loading'));
    }, 200);
  }

  syncCols() {
    if (this.layout) this.layout.dataset.cols = this.cols;
    this.syncButtons();
  }

  syncButtons() {
    this.querySelectorAll('button[data-cols]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.cols === this.cols));
    });
  }

  initStagger() {
    const groups = [...this.querySelectorAll('[data-stagger]:not(.is-in)')];
    if (!('IntersectionObserver' in window) || reduced()) {
      groups.forEach((group) => group.classList.add('is-in'));
      return;
    }
    this.observer?.disconnect();
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        this.observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    groups.forEach((group) => this.observer.observe(group));
  }

  sectionUrl(url) {
    const target = new URL(url, window.location.origin);
    target.searchParams.set('section_id', this.sectionId);
    return target.toString();
  }

  async fetchSection(url, signal) {
    const response = await fetch(this.sectionUrl(url), { signal });
    if (!response.ok) throw new Error(`Section request failed: ${response.status}`);
    return new DOMParser().parseFromString(await response.text(), 'text/html');
  }

  async render(url, { push = true, scroll = false } = {}) {
    this.fetchController?.abort();
    this.fetchController = new AbortController();
    const body = this.body;
    const focusedId = document.activeElement?.id;
    body?.classList.add('is-loading');
    body?.setAttribute('aria-busy', 'true');
    const update = collectionUpdate(this, url);
    try {
      const doc = await this.fetchSection(url, this.fetchController.signal);
      const nextBody = doc.querySelector('[data-shop-body]');
      const nextSide = doc.querySelector('[data-shop-side]');
      if (nextBody && body) body.replaceChildren(...nextBody.childNodes);
      update.resolve(nextBody);
      if (nextSide && this.side) this.side.replaceChildren(...nextSide.childNodes);
      const eyebrow = doc.querySelector('.shop-hero-eyebrow');
      if (eyebrow) this.querySelector('.shop-hero-eyebrow')?.replaceChildren(...eyebrow.childNodes);
      this.querySelectorAll('[data-stagger]').forEach((group) => group.classList.add('is-in', 'is-instant'));
      this.syncCols();
      this.syncDrawer();
      this.initLoadMore();
      this.reveal(this.body ? [this.body] : []);
      if (push) {
        const clean = new URL(url, window.location.origin);
        clean.searchParams.delete('section_id');
        history.pushState({}, '', clean.toString());
      }
      if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
      if (scroll) this.body?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    } catch (error) {
      update.reject(error);
      if (error.name !== 'AbortError') window.location.assign(url);
      return;
    } finally {
      body?.classList.remove('is-loading');
      body?.setAttribute('aria-busy', 'false');
    }
  }

  reveal(nodes) {
    if (nodes.length && typeof window.themeReveal === 'function') window.themeReveal(nodes);
  }

  initLoadMore() {
    initLoadMore(this);
  }

  queueAutoLoad() {
    queueAutoLoad(this);
  }

  loadMore() {
    loadMore(this);
  }
}

if (!customElements.get('collection-page')) customElements.define('collection-page', CollectionPage);
