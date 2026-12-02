import { announcePanel, isolate, lockBodyScroll, onOtherPanelOpen, release, restoreFocus, unlockBodyScrollAfter } from 'global';

class SearchOverlay extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;
    this.triggers = [...document.querySelectorAll(`[data-search-trigger][aria-controls="${this.id}"]`)];
    this.form = this.querySelector('form');
    this.input = this.querySelector('input[type="search"]');
    this.clear = this.querySelector('[data-search-clear]');
    this.results = this.querySelector('[data-search-results]');
    this.list = this.querySelector('[data-search-list]');
    this.hint = this.querySelector('[data-search-hint]');
    this.all = this.querySelector('[data-search-all]');
    this.allLabel = this.querySelector('[data-search-all-label]');
    this.hintDefault = this.hint?.textContent.trim() || '';
    this.timer = null;
    this.request = null;
    this.lastTerm = '';
    this.lastTrigger = null;
    this.labels = {
      open: this.triggers[0]?.getAttribute('aria-label') || '',
      close: this.dataset.labelClose || '',
    };

    this.triggers.forEach((trigger) => {
      trigger.addEventListener(
        'click',
        (event) => {
          event.preventDefault();
          if (this.classList.contains('is-open')) {
            this.close();
            return;
          }
          this.lastTrigger = trigger;
          this.open();
        },
        { signal }
      );
    });

    this.input?.addEventListener(
      'input',
      () => {
        this.updateClear();
        this.queue();
      },
      { signal }
    );
    this.input?.addEventListener('keydown', (event) => this.onKeydown(event), { signal });

    this.clear?.addEventListener(
      'click',
      () => {
        this.input.value = '';
        this.updateClear();
        this.reset();
        this.input.focus();
      },
      { signal }
    );

    this.addEventListener(
      'click',
      (event) => {
        if (event.target === this) this.close();
      },
      { signal }
    );

    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape' && this.classList.contains('is-open')) this.close();
      },
      { signal }
    );

    onOtherPanelOpen('search', () => this.classList.contains('is-open') && this.close(), signal);
    this.updateClear();
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.request?.abort();
    window.clearTimeout(this.timer);
    release(this);
  }

  setTriggerState(isOpen) {
    this.triggers.forEach((trigger) => {
      trigger.classList.toggle('is-active', isOpen);
      trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      trigger.setAttribute('aria-label', isOpen && this.labels.close ? this.labels.close : this.labels.open);
    });
  }

  open() {
    announcePanel('search');
    this.classList.add('is-open');
    this.setAttribute('aria-hidden', 'false');
    this.removeAttribute('inert');
    isolate(this, this.triggers);
    this.setTriggerState(true);
    lockBodyScroll();
    this.updateClear();
    window.setTimeout(() => this.input?.focus(), 50);
  }

  close() {
    this.classList.remove('is-open');
    this.setAttribute('aria-hidden', 'true');
    this.setAttribute('inert', '');
    release(this);
    this.setTriggerState(false);
    unlockBodyScrollAfter(this, 400);
    if (this.lastTrigger) {
      restoreFocus(this.lastTrigger);
      this.lastTrigger = null;
    }
  }

  updateClear() {
    if (this.input && this.clear) this.clear.hidden = !this.input.value.trim();
  }

  setHint(text) {
    if (!this.hint) return;
    this.hint.textContent = text;
    this.hint.hidden = !text;
  }

  setBusy(isBusy) {
    this.results?.classList.toggle('is-loading', isBusy);
    this.results?.setAttribute('aria-busy', isBusy ? 'true' : 'false');
  }

  setExpanded(isExpanded) {
    this.input?.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
    if (!isExpanded) this.input?.removeAttribute('aria-activedescendant');
  }

  reset() {
    this.list?.replaceChildren();
    if (this.all) this.all.hidden = true;
    this.setBusy(false);
    this.setExpanded(false);
    this.setHint(this.hintDefault);
    this.lastTerm = '';
  }

  queue() {
    const term = this.input.value.trim();
    window.clearTimeout(this.timer);
    if (term.length < 2) {
      this.request?.abort();
      this.reset();
      return;
    }
    this.lastTerm = term;
    this.timer = window.setTimeout(() => this.search(term), 260);
  }

  async search(term) {
    this.request?.abort();
    this.request = new AbortController();
    this.setBusy(true);
    this.setHint(this.dataset.labelSearching || '');

    const url = new URL(`${window.Shopify.routes.root}search/suggest`, window.location.origin);
    url.searchParams.set('q', term);
    url.searchParams.set('resources[type]', 'product,page,article');
    url.searchParams.set('resources[limit]', '5');
    url.searchParams.set('resources[limit_scope]', 'all');
    url.searchParams.set('section_id', 'predictive-search');

    try {
      const response = await fetch(url, { signal: this.request.signal });
      if (!response.ok) throw new Error(`${response.status}`);
      const html = await response.text();
      if (term !== this.lastTerm) return;
      this.setBusy(false);
      this.render(html, term);
    } catch (error) {
      if (error.name === 'AbortError') return;
      this.setBusy(false);
      this.setExpanded(false);
      this.setHint(this.dataset.labelError || '');
    }
  }

  render(html, term) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const source = doc.querySelector('[data-predictive-results]');
    const rows = source ? [...source.children] : [];
    this.list.replaceChildren(...rows);

    if (!rows.length) {
      this.setExpanded(false);
      this.setHint((this.dataset.labelNoMatches || '').replace('%s', term));
      if (this.all) this.all.hidden = true;
      return;
    }

    this.setExpanded(true);
    this.setHint('');
    if (this.all) {
      const allUrl = new URL(this.form.action, window.location.origin);
      allUrl.searchParams.set('q', term);
      this.all.href = allUrl.pathname + allUrl.search;
      this.all.hidden = false;
    }
  }

  onKeydown(event) {
    const options = [...this.list.querySelectorAll('[role="option"]')];
    if (!options.length || !['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    const current = options.findIndex((option) => option.getAttribute('aria-selected') === 'true');

    if (event.key === 'Enter') {
      if (current < 0) return;
      event.preventDefault();
      options[current].click();
      return;
    }

    event.preventDefault();
    const next = event.key === 'ArrowDown' ? (current + 1) % options.length : (current - 1 + options.length) % options.length;
    options.forEach((option, index) => option.setAttribute('aria-selected', index === next ? 'true' : 'false'));
    this.input.setAttribute('aria-activedescendant', options[next].id);
    options[next].scrollIntoView({ block: 'nearest' });
  }
}

if (!customElements.get('search-overlay')) customElements.define('search-overlay', SearchOverlay);
