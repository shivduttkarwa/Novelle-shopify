import { loadGsap, whenIntroDone, whenPreloaderDone } from 'motion';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const designMode = Boolean(window.Shopify && window.Shopify.designMode);

class HeroSlideshow extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;

    this.querySelector('[data-hero-scroll]')?.addEventListener(
      'click',
      () => window.scrollTo({ top: this.offsetTop + this.offsetHeight, behavior: reducedMotion ? 'auto' : 'smooth' }),
      { signal }
    );

    if (reducedMotion) return;

    try {
      this.slides = JSON.parse(this.querySelector('[data-hero-slides]')?.textContent || '[]');
    } catch (error) {
      this.slides = [];
    }
    this.canvas = this.querySelector('[data-hero-canvas]');
    if (!this.slides.length || !this.canvas) {
      this.classList.add('is-placeholder');
      return;
    }

    this.label = this.querySelector('[data-hero-label]');
    this.parts = {
      heading: this.querySelector('[data-hero-heading]'),
      text: this.querySelector('[data-hero-text]'),
      cta: this.querySelector('[data-hero-cta]'),
      cta2: this.querySelector('[data-hero-cta2]'),
    };
    this.panel = this.querySelector('.hero-panel');
    this.controls = this.querySelector('[data-hero-controls]');
    this.pauseButton = this.querySelector('[data-hero-pause]');
    this.dots = [...this.querySelectorAll('[data-hero-dot]')];
    this.subtitles = [...this.querySelectorAll('[data-hero-subtitles] .hero-subtitle')];
    this.labelChars = [];
    this.pending = { label: -1, dir: 0, labelFired: false, panel: -1, panelFired: false, labelBox: null, panelBox: null };
    this.paused = { editor: false, focus: false, user: false };

    if (!designMode) {
      loadGsap()
        .then((gsap) => {
          this.gsap = gsap;
        })
        .catch(() => {});
    }

    if (this.label) this.label.textContent = this.labelFor(0);
    this.setActiveSubtitle(0);
    this.bind(signal);
    this.boot();
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.resizeObserver?.disconnect();
    cancelAnimationFrame(this.reserveFrame);
    this.renderer?.destroy();
    this.renderer = null;
    const { heading, text, cta, cta2 } = this.parts || {};
    this.gsap?.killTweensOf([this.label, heading, text, cta, cta2, ...(this.labelChars || [])].filter(Boolean));
  }

  async boot() {
    const [{ HeroCanvas }, text] = await Promise.all([import('hero-canvas'), import('hero-text')]);
    if (!this.isConnected) return;
    this.text = text;
    this.renderer = new HeroCanvas({
      canvas: this.canvas,
      hero: this,
      slides: this.slides,
      mobileQuery: window.matchMedia('(max-width: 767.98px)'),
      hooks: {
        onControls: (total) => this.showControls(total),
        onBegin: (index, dir) => this.onBegin(index, dir),
        onWave: (waveX, dir) => this.onWave(waveX, dir),
      },
    });
    this.syncPause();
    this.watchPanel();
    whenPreloaderDone(() =>
      whenIntroDone(() => {
        if (!this.renderer) return;
        this.renderer.openGate();
        this.setActiveDot(this.renderer.current);
      })
    );
  }

  watchPanel() {
    if (!this.panel || this.slides.length < 2) return;
    const schedule = (force) => {
      cancelAnimationFrame(this.reserveFrame);
      this.reserveFrame = requestAnimationFrame(() => this.reservePanel(force));
    };
    this.resizeObserver = new ResizeObserver(() => schedule(false));
    this.resizeObserver.observe(this);
    document.fonts?.addEventListener('loadingdone', () => schedule(true), { signal: this.controller.signal });
    document.fonts?.ready.then(() => {
      if (this.isConnected) schedule(true);
    });
  }

  reservePanel(force) {
    const panel = this.panel;
    if (!panel?.parentElement || !this.text) return;
    const width = panel.getBoundingClientRect().width;
    if (!width || (!force && width === this.reservedWidth)) return;
    this.reservedWidth = width;
    const tallest = this.text.tallestPanel(panel, width, this.slides);
    this.style.setProperty('--hero-panel-min', `${tallest}px`);
  }

  bind(signal) {
    this.subtitles.forEach((button, index) => button.addEventListener('click', () => this.jump(index), { signal }));
    this.dots.forEach((dot) => dot.addEventListener('click', () => this.jump(Number(dot.dataset.heroDot), true), { signal }));
    this.pauseButton?.addEventListener(
      'click',
      () => {
        this.paused.user = !this.paused.user;
        this.syncPause();
      },
      { signal }
    );

    this.addEventListener('focusin', () => this.setPause('focus', true), { signal });
    this.addEventListener(
      'focusout',
      (event) => {
        if (!this.contains(event.relatedTarget)) this.setPause('focus', false);
      },
      { signal }
    );

    const forThis = (event) => event.detail?.sectionId === this.dataset.sectionId;
    document.addEventListener(
      'shopify:block:select',
      (event) => {
        if (!forThis(event)) return;
        this.setPause('editor', true);
        const index = this.slides.findIndex((slide) => slide.blockId === event.detail.blockId);
        if (index >= 0) this.jump(index, true);
      },
      { signal }
    );
    document.addEventListener(
      'shopify:block:deselect',
      (event) => {
        if (forThis(event)) this.setPause('editor', false);
      },
      { signal }
    );
  }

  setPause(reason, value) {
    this.paused[reason] = value;
    this.syncPause();
  }

  syncPause() {
    const user = this.paused.user;
    this.classList.toggle('is-paused', user);
    if (this.pauseButton) {
      this.pauseButton.setAttribute('aria-pressed', user ? 'true' : 'false');
      this.pauseButton.setAttribute('aria-label', user ? this.pauseButton.dataset.labelPlay : this.pauseButton.dataset.labelPause);
    }
    const renderer = this.renderer;
    if (!renderer) return;
    const paused = this.paused.editor || this.paused.focus || user;
    if (renderer.paused && !paused) {
      if (renderer.lastSlide >= 0) renderer.lastSlide = performance.now();
      this.setActiveDot(renderer.displayIndex());
    }
    renderer.paused = paused;
  }

  jump(index, exact) {
    const renderer = this.renderer;
    if (!renderer || renderer.total() < 2) return;
    const target = exact ? index : index % renderer.total();
    const from = renderer.displayIndex();
    if (target !== from) renderer.goTo(target, target > from ? 1 : -1);
  }

  labelFor(index) {
    const fallback = String(this.slides[0]?.label || this.label?.textContent || '').trim();
    return String(this.slides[index]?.label || fallback).trim() || fallback;
  }

  setActiveSubtitle(index) {
    const count = this.subtitles.length;
    if (!count) return;
    const on = ((index % count) + count) % count;
    this.subtitles.forEach((el, i) => {
      el.classList.toggle('is-active', i === on);
      el.setAttribute('aria-current', i === on ? 'true' : 'false');
    });
  }

  setActiveDot(index) {
    this.setActiveSubtitle(index);
    const duration = this.renderer ? this.renderer.cycleDuration() : 5400;
    this.dots.forEach((dot, i) => {
      const fill = dot.querySelector('.hero-dot-fill');
      const current = i === index;
      dot.classList.toggle('is-active', current);
      dot.setAttribute('aria-current', current ? 'true' : 'false');
      if (!fill) return;
      fill.style.transition = 'none';
      fill.style.transform = 'scaleX(0)';
      if (current && this.renderer?.gateOpen && !this.paused.user) {
        void fill.offsetWidth;
        fill.style.transition = `transform ${duration}ms linear`;
        fill.style.transform = 'scaleX(1)';
      }
    });
  }

  showControls(total) {
    if (!this.controls || total < 2) return;
    this.controls.hidden = false;
    this.setActiveDot(this.renderer.current);
  }

  onBegin(index, dir) {
    const pending = this.pending;
    pending.panel = index;
    pending.panelFired = false;
    pending.panelBox = this.panel ? this.measure(this.panel) : null;
    pending.labelBox = this.label ? this.measure(this.label) : null;
    if (this.label) {
      pending.label = index;
      pending.dir = dir || 0;
      pending.labelFired = false;
      if (!this.gsap) this.label.textContent = this.labelFor(index);
    }
    this.setActiveDot(index);
  }

  measure(el) {
    const heroBox = this.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return { left: box.left - heroBox.left, right: box.right - heroBox.left, middle: box.top - heroBox.top + box.height / 2 };
  }

  crossed(box, waveX, dir) {
    if (!box) return true;
    const leading = dir === 1 ? box.left : box.right;
    const at = waveX(box.middle);
    return dir === 1 ? at >= leading : at <= leading;
  }

  onWave(waveX, dir) {
    const pending = this.pending;
    if (!pending.labelFired && this.label && pending.label >= 0 && this.crossed(pending.labelBox, waveX, dir)) {
      pending.labelFired = true;
      if (this.gsap) this.labelChars = this.text.waveLabel(this.label, this.labelFor(pending.label), pending.dir, this.labelChars, this.gsap);
    }
    if (!pending.panelFired && this.panel && pending.panel >= 0 && this.crossed(pending.panelBox, waveX, dir)) {
      pending.panelFired = true;
      this.text.swapPanel(this.parts, this.slides[pending.panel], this.gsap);
    }
  }
}

if (!customElements.get('hero-slideshow')) customElements.define('hero-slideshow', HeroSlideshow);
