class FaqList extends HTMLElement {
  connectedCallback() {
    this.tabs = [...this.querySelectorAll('[data-faq-tab]')];
    this.panels = [...this.querySelectorAll('.faq-panel')];
    this.items = [...this.querySelectorAll('[data-faq-item]')];

    this.items.forEach((item) => {
      const button = item.querySelector('.faq-question');
      const answer = item.querySelector('.faq-answer');
      answer.hidden = true;
      answer.dataset.faqState = 'closed';
      answer.style.height = '0px';
      button.addEventListener('click', () => this.toggle(item));
    });

    this.tabs.forEach((tab) => {
      tab.addEventListener('click', () => this.select(tab));
      tab.addEventListener('keydown', (event) => this.onTabKey(event, tab));
    });

    this.onBlockSelect = (event) => {
      const tab = event.target.closest('[data-faq-tab]');
      const item = event.target.closest('[data-faq-item]');
      if (tab) this.select(tab);
      if (item) {
        const panel = item.closest('.faq-panel');
        this.select(this.tabs.find((candidate) => candidate.getAttribute('aria-controls') === panel.id));
        this.open(item);
      }
    };
    this.closest('.shopify-section')?.addEventListener('shopify:block:select', this.onBlockSelect);
  }

  disconnectedCallback() {
    this.closest('.shopify-section')?.removeEventListener('shopify:block:select', this.onBlockSelect);
  }

  select(tab) {
    if (!tab) return;
    this.tabs.forEach((item) => {
      const selected = item === tab;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-selected', selected ? 'true' : 'false');
      item.tabIndex = selected ? 0 : -1;
    });
    this.panels.forEach((panel) => {
      const active = panel.id === tab.getAttribute('aria-controls');
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
  }

  onTabKey(event, tab) {
    const keys = { ArrowRight: 1, ArrowLeft: -1 };
    if (!(event.key in keys) && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const current = this.tabs.indexOf(tab);
    let next = (current + keys[event.key] + this.tabs.length) % this.tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = this.tabs.length - 1;
    this.tabs[next].focus();
    this.select(this.tabs[next]);
  }

  toggle(item) {
    const answer = item.querySelector('.faq-answer');
    const wasOpen = !answer.hidden && answer.dataset.faqState !== 'closing';
    item.closest('.faq-panel').querySelectorAll('[data-faq-item]').forEach((sibling) => {
      if (sibling !== item) this.close(sibling);
    });
    if (wasOpen) this.close(item);
    else this.open(item);
  }

  settle(answer, state) {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      answer.removeEventListener('transitionend', onEnd);
      if (answer.dataset.faqState !== state) return;
      if (state === 'opening') {
        answer.style.height = 'auto';
        answer.dataset.faqState = 'open';
      } else {
        answer.hidden = true;
        answer.dataset.faqState = 'closed';
      }
    };
    const onEnd = (event) => {
      if (event.target === answer && event.propertyName === 'height') finish();
    };
    answer.addEventListener('transitionend', onEnd);
    window.setTimeout(finish, 420);
  }

  open(item) {
    const button = item.querySelector('.faq-question');
    const answer = item.querySelector('.faq-answer');
    if (answer.dataset.faqState === 'opening' || answer.dataset.faqState === 'open') return;
    answer.hidden = false;
    answer.dataset.faqState = 'opening';
    answer.style.height = '0px';
    answer.getBoundingClientRect();
    item.classList.add('is-open');
    button.setAttribute('aria-expanded', 'true');
    answer.style.height = `${answer.scrollHeight}px`;
    this.settle(answer, 'opening');
  }

  close(item) {
    const button = item.querySelector('.faq-question');
    const answer = item.querySelector('.faq-answer');
    if (answer.hidden || answer.dataset.faqState === 'closing' || answer.dataset.faqState === 'closed') return;
    answer.dataset.faqState = 'closing';
    answer.style.height = `${answer.scrollHeight}px`;
    answer.getBoundingClientRect();
    item.classList.remove('is-open');
    button.setAttribute('aria-expanded', 'false');
    answer.style.height = '0px';
    this.settle(answer, 'closing');
  }
}

if (!customElements.get('faq-list')) customElements.define('faq-list', FaqList);
