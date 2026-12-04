import { loadGsap } from 'motion';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const RING_LENGTH = 113.1;

class SiteFooter extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;

    this.initClock();
    this.initTopRing(signal);
    this.initNewsletterResult();
    if (!reducedMotion) {
      this.initMagnetic(signal);
      this.initLinkRoll();
    }
    this.initParallax();
    this.initLiquid(signal);
  }

  disconnectedCallback() {
    this.controller?.abort();
    window.clearInterval(this.clock);
    this.parallax?.scrollTrigger?.kill();
    this.parallax?.kill();
    this.liquidObserver?.disconnect();
    this.liquid?.destroy();
    this.parallax = null;
    this.liquid = null;
  }

  initClock() {
    const el = this.querySelector('[data-footer-time]');
    if (!el) return;
    const tick = () => {
      const now = new Date();
      el.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    };
    tick();
    this.clock = window.setInterval(tick, 30000);
  }

  initTopRing(signal) {
    const button = this.querySelector('[data-footer-top]');
    if (!button) return;
    const ring = button.querySelector('.footer-top-ring');
    let queued = false;

    const update = () => {
      queued = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (ring) ring.style.strokeDashoffset = String(RING_LENGTH * (1 - progress));
    };

    window.addEventListener(
      'scroll',
      () => {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(update);
      },
      { passive: true, signal }
    );
    update();

    button.addEventListener(
      'click',
      () => {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      },
      { signal }
    );
  }

  initNewsletterResult() {
    const result = this.querySelector('[data-news-result]');
    if (result && result.textContent.trim()) result.focus({ preventScroll: true });
  }

  initMagnetic(signal) {
    this.querySelectorAll('[data-magnetic]').forEach((el) => {
      el.addEventListener(
        'pointermove',
        (event) => {
          const box = el.getBoundingClientRect();
          const dx = (event.clientX - (box.left + box.width / 2)) * 0.3;
          const dy = (event.clientY - (box.top + box.height / 2)) * 0.3;
          el.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
        },
        { signal }
      );
      el.addEventListener(
        'pointerleave',
        () => {
          el.style.transform = '';
        },
        { signal }
      );
    });
  }

  initLinkRoll() {
    this.querySelectorAll('.footer-menu a').forEach((link) => {
      const label = link.textContent.trim();
      if (!label || link.querySelector('.footer-roll')) return;
      const roll = document.createElement('span');
      const repeat = document.createElement('span');
      roll.className = 'footer-roll';
      repeat.className = 'footer-roll-b';
      repeat.textContent = label;
      repeat.setAttribute('aria-hidden', 'true');
      roll.textContent = label;
      roll.appendChild(repeat);
      link.replaceChildren(roll);
    });
  }

  async initParallax() {
    const media = this.querySelector('.footer-brand-media');
    const footer = this.querySelector('.footer');
    if (!media || !footer || reducedMotion || window.Shopify?.designMode) return;
    try {
      const gsap = await loadGsap(['ScrollTrigger']);
      if (!this.isConnected) return;
      this.parallax = gsap.fromTo(
        media,
        { yPercent: -24 },
        {
          yPercent: 24,
          ease: 'none',
          scrollTrigger: { trigger: footer, start: 'top bottom', end: 'bottom bottom', scrub: 0.6 },
        }
      );
    } catch (error) {
      console.error(error);
    }
  }

  initLiquid(signal) {
    const band = this.querySelector('.footer-brand[data-liquid]');
    if (!band || reducedMotion) return;
    this.addEventListener('background-video:toggle', (event) => this.liquid?.setPaused(event.detail.paused), { signal });
    this.liquidObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        this.liquidObserver.disconnect();
        this.loadLiquid(band);
      },
      { rootMargin: '100% 0px' }
    );
    this.liquidObserver.observe(band);
  }

  async loadLiquid(band) {
    try {
      const { createLiquid } = await import('footer-liquid');
      if (!this.isConnected) return;
      this.liquid = createLiquid(band);
      if (band.querySelector('background-video.is-paused')) this.liquid?.setPaused(true);
    } catch (error) {
      console.error(error);
    }
  }
}

class LocalizationForm extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;
    this.form = this.querySelector('form');
    this.disclosure = this.querySelector('[data-field]');
    this.button = this.disclosure?.querySelector('button');
    this.list = this.disclosure?.querySelector('ul');
    if (!this.form || !this.button || !this.list) return;

    this.button.addEventListener('click', () => this.toggle(this.list.hidden), { signal });
    this.list.addEventListener(
      'click',
      (event) => {
        const option = event.target.closest('[data-value]');
        if (!option) return;
        event.preventDefault();
        this.select(option.dataset.value);
      },
      { signal }
    );
    this.addEventListener('keydown', (event) => this.onKeydown(event), { signal });
    this.addEventListener(
      'focusout',
      (event) => {
        if (!this.contains(event.relatedTarget)) this.toggle(false);
      },
      { signal }
    );
    document.addEventListener(
      'click',
      (event) => {
        if (!this.contains(event.target)) this.toggle(false);
      },
      { signal }
    );
  }

  disconnectedCallback() {
    this.controller?.abort();
  }

  get options() {
    return [...this.list.querySelectorAll('[data-value]')];
  }

  toggle(open) {
    this.list.hidden = !open;
    this.button.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) this.list.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
  }

  select(value) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = this.disclosure.dataset.field;
    input.value = value;
    this.form.appendChild(input);
    this.form.submit();
  }

  onKeydown(event) {
    if (event.key === 'Escape' && !this.list.hidden) {
      event.preventDefault();
      this.toggle(false);
      this.button.focus();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const options = this.options;
    if (!options.length) return;
    event.preventDefault();
    if (this.list.hidden) this.toggle(true);
    const index = options.indexOf(document.activeElement);
    const current = options.findIndex((option) => option.getAttribute('aria-current') === 'true');
    const start = index >= 0 ? index : current;
    let next;
    if (start < 0) next = event.key === 'ArrowDown' ? 0 : options.length - 1;
    else if (index < 0) next = start;
    else next = (start + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
    options[next].focus();
  }
}

if (!customElements.get('site-footer')) customElements.define('site-footer', SiteFooter);
if (!customElements.get('localization-form')) customElements.define('localization-form', LocalizationForm);
