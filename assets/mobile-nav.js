import { announcePanel, isolate, lockBodyScroll, onOtherPanelOpen, release, unlockBodyScrollAfter } from 'global';

const CLOSE_MS = 720;
const SVG_NS = 'http://www.w3.org/2000/svg';

function chevron(points) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  for (const [key, value] of Object.entries({
    width: '16',
    height: '16',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  })) {
    svg.setAttribute(key, value);
  }
  const line = document.createElementNS(SVG_NS, 'polyline');
  line.setAttribute('points', points);
  svg.appendChild(line);
  return svg;
}

class MobileNav extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;
    this.toggle = document.querySelector(`[data-nav-toggle][aria-controls="${this.id}"]`);
    this.stack = [];
    this.closingTimer = null;
    if (!this.toggle) return;

    this.buildDrilldown();

    this.toggle.addEventListener('click', () => this.setOpen(!this.classList.contains('is-open')), { signal });

    this.addEventListener(
      'click',
      (event) => {
        const link = event.target.closest('a');
        if (!link || link.classList.contains('mnav-drill-link')) return;
        this.setOpen(false);
      },
      { signal }
    );

    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape' || !this.classList.contains('is-open')) return;
        if (this.stack.length > 1) {
          this.back();
          return;
        }
        this.setOpen(false);
        this.toggle.focus();
      },
      { signal }
    );

    window.addEventListener(
      'resize',
      () => {
        if (this.classList.contains('is-open')) this.updateOrigin();
      },
      { signal }
    );

    onOtherPanelOpen('nav', () => this.classList.contains('is-open') && this.setOpen(false), signal);
  }

  disconnectedCallback() {
    this.controller?.abort();
    window.clearTimeout(this.closingTimer);
    document.body.classList.remove('nav-open', 'nav-closing');
    release(this);
  }

  label(name, title) {
    const text = this.dataset[name] || '';
    return title === undefined ? text : text.replace('%s', title);
  }

  updateOrigin() {
    const navRect = this.getBoundingClientRect();
    const toggleRect = this.toggle.getBoundingClientRect();
    this.style.setProperty('--mobile-nav-origin-x', `${toggleRect.left + toggleRect.width / 2 - navRect.left}px`);
    this.style.setProperty('--mobile-nav-origin-y', `${toggleRect.top + toggleRect.height / 2 - navRect.top}px`);
  }

  setOpen(isOpen) {
    const wasOpen = this.classList.contains('is-open');
    if (isOpen) {
      this.updateOrigin();
      announcePanel('nav');
    }
    this.classList.toggle('is-open', isOpen);
    this.toggle.classList.toggle('is-open', isOpen);
    this.toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    this.toggle.setAttribute('aria-label', isOpen ? this.label('labelClose') : this.label('labelOpen'));
    this.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    this.toggleAttribute('inert', !isOpen);
    if (isOpen) isolate(this, [this.toggle]);
    else release(this);
    document.body.classList.toggle('nav-open', isOpen);
    if (isOpen) lockBodyScroll();
    else unlockBodyScrollAfter(this, 800);

    if (isOpen || wasOpen) {
      window.clearTimeout(this.closingTimer);
      if (isOpen) {
        document.body.classList.remove('nav-closing');
      } else {
        document.body.classList.add('nav-closing');
        this.closingTimer = window.setTimeout(() => document.body.classList.remove('nav-closing'), CLOSE_MS);
      }
    }

    if (!isOpen) window.setTimeout(() => this.reset(), 380);
  }

  show(panel, from) {
    if (from) {
      from.classList.remove('is-current');
      from.classList.add('is-behind');
    }
    panel.classList.remove('is-behind');
    panel.classList.add('is-current');
    panel.scrollTop = 0;
    this.stack.push(panel);
    panel.querySelector('a, button')?.focus({ preventScroll: true });
  }

  back() {
    if (this.stack.length < 2) return;
    const current = this.stack.pop();
    const previous = this.stack[this.stack.length - 1];
    current.classList.remove('is-current');
    previous.classList.remove('is-behind');
    previous.classList.add('is-current');
  }

  reset() {
    while (this.stack.length > 1) this.stack.pop().classList.remove('is-current', 'is-behind');
    if (this.stack.length) {
      this.stack[0].classList.remove('is-behind');
      this.stack[0].classList.add('is-current');
    }
  }

  buildDrilldown() {
    const nav = this.querySelector('nav');
    const root = nav?.querySelector('.mobile-nav-list');
    if (!nav || !root) return;

    nav.classList.add('mnav-panels');
    root.classList.add('mnav-panel', 'is-current');
    this.stack = [root];

    [...root.querySelectorAll('.sub-menu')].forEach((sub) => {
      const parentLi = sub.parentNode;
      const trigger = parentLi?.querySelector('a');
      if (!trigger) return;

      const title = trigger.textContent.trim();
      const href = trigger.getAttribute('href') || '';
      const hasLink = href && href !== '#';

      const panel = document.createElement('div');
      panel.className = 'mnav-panel';
      const head = document.createElement('div');
      head.className = 'mnav-head';
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'mnav-back';
      back.setAttribute('aria-label', this.label('labelBack'));
      back.appendChild(chevron('15 18 9 12 15 6'));
      back.addEventListener('click', () => this.back());
      const heading = document.createElement('span');
      heading.className = 'mnav-title';
      heading.textContent = title;
      head.append(back, heading);
      panel.appendChild(head);

      if (hasLink) {
        const viewAll = document.createElement('li');
        viewAll.className = 'mnav-viewall';
        const viewAllLink = document.createElement('a');
        viewAllLink.href = href;
        viewAllLink.textContent = this.label('labelViewAll', title);
        viewAll.appendChild(viewAllLink);
        sub.insertBefore(viewAll, sub.firstChild);
      }

      panel.appendChild(sub);
      nav.appendChild(panel);

      if (hasLink) {
        const drill = document.createElement('button');
        drill.type = 'button';
        drill.className = 'mnav-drill';
        drill.setAttribute('aria-label', this.label('labelOpenSubmenu', title));
        drill.appendChild(chevron('9 18 15 12 9 6'));
        parentLi.classList.add('mnav-has-children');
        parentLi.appendChild(drill);
        drill.addEventListener('click', () => this.show(panel, drill.closest('.mnav-panel')));
      } else {
        trigger.classList.add('mnav-drill-link');
        trigger.setAttribute('aria-haspopup', 'true');
        trigger.appendChild(chevron('9 18 15 12 9 6'));
        trigger.addEventListener('click', (event) => {
          event.preventDefault();
          this.show(panel, trigger.closest('.mnav-panel'));
        });
      }
    });
  }
}

if (!customElements.get('mobile-nav')) customElements.define('mobile-nav', MobileNav);
