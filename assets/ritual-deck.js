import { loadGsap } from 'motion';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const designMode = Boolean(window.Shopify && window.Shopify.designMode);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const smooth = (value) => value * value * (3 - 2 * value);

class RitualDeck extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    this.cleanups = [];
    if (reducedMotion) this.classList.add('is-ritual-static');

    const mobileQuery = window.matchMedia('(max-width: 991px)');
    const startMobile = () => {
      if (this.mobileStarted || !mobileQuery.matches) return;
      this.mobileStarted = true;
      import('ritual-mobile')
        .then(({ initMobile }) => {
          if (this.isConnected) this.cleanups.push(initMobile(this));
        })
        .catch((error) => console.error(error));
    };
    startMobile();
    mobileQuery.addEventListener('change', startMobile, { signal: this.controller.signal });

    if (!reducedMotion && window.matchMedia('(min-width: 992px)').matches) this.initDesktop();
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.cleanups?.forEach((cleanup) => cleanup?.());
    this.cleanups = [];
  }

  async initDesktop() {
    const stage = this.querySelector('.ritual-stage');
    const cards = [...this.querySelectorAll('.ritual-card')];
    if (!stage || cards.length < 2) return;
    const { signal } = this.controller;
    const dots = this.querySelector('[data-ritual-dots]');
    const label = this.querySelector('[data-ritual-label]');

    let gsap = null;
    if (!designMode) {
      try {
        gsap = await loadGsap(['ScrollTrigger']);
      } catch (error) {
        gsap = null;
      }
    }
    if (!this.isConnected) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'ritual-peel-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    this.cleanups.push(() => canvas.remove());

    let peel = null;
    let renderCard = null;
    try {
      const module = await import('ritual-peel');
      renderCard = module.renderCard;
      peel = window.WebGLRenderingContext ? module.createPeel(canvas, cards.length) : null;
      if (peel) {
        this.cleanups.push(() => peel.destroy());
        cards.forEach((card) => module.prepareIcon(card.querySelector('.ritual-card-kicker'), () => queueTextures()));
      }
    } catch (error) {
      peel = null;
    }
    if (!this.isConnected) return;

    let rebuildTimer = null;
    const buildTextures = () => {
      if (!peel) return;
      cards.forEach((card, index) => {
        const snapshot = renderCard(card);
        if (snapshot) peel.upload(index, snapshot);
      });
    };
    const queueTextures = () => {
      window.clearTimeout(rebuildTimer);
      rebuildTimer = window.setTimeout(buildTextures, 180);
    };
    this.cleanups.push(() => window.clearTimeout(rebuildTimer));

    if (peel) {
      (document.fonts?.ready || Promise.resolve()).then(queueTextures);
      cards.forEach((card) => {
        const img = card.querySelector('.ritual-card-media img');
        if (img && !img.complete) img.addEventListener('load', queueTextures, { signal });
      });
      window.addEventListener('resize', queueTextures, { signal });
      queueTextures();
    }

    if (gsap) {
      import('ritual-entrance')
        .then(({ deckEntrance }) => {
          if (this.isConnected) this.cleanups.push(deckEntrance(this, gsap, cards, queueTextures));
        })
        .catch(() => {});
    }
    cards.forEach((card) => card.querySelector('.ritual-card-media img')?.decode?.().catch(() => {}));

    let progress = 0;
    let base = 0;
    let caption = 0;
    let flying = -1;
    let flightIndex = -1;
    let flightMode = '';
    let linger = 0;
    let needsRender = true;

    const setBase = (index) => {
      if (base === index) return;
      base = index;
      cards.forEach((card, i) => card.classList.toggle('is-base', i === index));
    };
    const setCaption = (index) => {
      if (caption === index || !cards[index]) return;
      caption = index;
      if (label) label.textContent = `${cards[index].dataset.title || ''} · ${String(index + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
    };
    const updateDots = (raw) => {
      if (!dots) return;
      [...dots.children].forEach((dot, index) => {
        dot.classList.toggle('is-current', index === Math.round(raw));
        if (dot.firstElementChild) dot.firstElementChild.style.transform = `scaleX(${clamp(raw - index + 1, 0, 1)})`;
      });
    };
    const clearFlight = () => {
      if (flying < 0) return;
      const style = cards[flying].style;
      style.opacity = style.transform = style.transformOrigin = style.borderRadius = style.clipPath = style.zIndex = '';
      flying = -1;
    };
    const domFlight = (index, t) => {
      const card = cards[index];
      if (!card) return;
      if (flying !== index) clearFlight();
      flying = index;
      const eased = smooth(t);
      const radius = 999 - eased * 975;
      card.style.zIndex = '3';
      card.style.opacity = t > 0.015 ? '1' : '0';
      card.style.transformOrigin = '50% 100%';
      card.style.transform = `translateY(${(1 - eased) * 112}%) scale(${0.72 + eased * 0.28}) rotate(${(1 - eased) * -5}deg)`;
      card.style.borderRadius = `${radius}px`;
      card.style.clipPath = `inset(${(1 - eased) * 22}% ${(1 - eased) * 20}% 0 round ${radius}px)`;
    };
    const drawPeel = (index, show) => {
      const rect = stage.getBoundingClientRect();
      const from = {
        x: rect.left + rect.width * 0.22,
        y: Math.max(window.innerHeight + 36, rect.bottom + rect.height * 0.22),
        w: rect.width * 0.56,
        h: Math.max(96, rect.height * 0.22),
      };
      const to = { x: rect.left, y: rect.top, w: rect.width, h: rect.height };
      return peel.draw({ imageIndex: index, from, to, show, r0: Math.min(from.w, from.h) / 2, r1: 24 });
    };

    const render = () => {
      const last = cards.length - 1;
      const raw = clamp(progress * last, 0, last);
      let current = Math.floor(raw);
      if (current >= last) current = last - 1;
      const next = current + 1;
      const t = clamp(raw - current, 0, 1);
      setCaption(clamp(Math.round(raw), 0, last));
      updateDots(raw);

      if (t < 0.006 || t > 0.994) {
        const landed = t > 0.994;
        setBase(landed ? next : current);
        clearFlight();
        if (landed && flightMode === 'gl' && linger < 3 && peel) {
          linger++;
          if (drawPeel(next, 1)) {
            canvas.style.opacity = '1';
            needsRender = true;
            return;
          }
        }
        flightIndex = -1;
        flightMode = '';
        linger = 0;
        canvas.style.opacity = '0';
        peel?.clear();
        return;
      }

      linger = 0;
      setBase(current);
      if (flightIndex !== next) {
        flightIndex = next;
        flightMode = peel && peel.isReady(next) ? 'gl' : 'dom';
      }
      if (flightMode === 'gl') {
        const drawn = drawPeel(next, t);
        canvas.style.opacity = drawn ? '1' : '0';
        if (drawn) clearFlight();
        else {
          flightMode = 'dom';
          domFlight(next, t);
        }
      } else {
        canvas.style.opacity = '0';
        peel?.clear();
        domFlight(next, t);
      }
    };

    const span = () => Math.max(1, this.offsetHeight - window.innerHeight);
    const tail = () => Math.round(Math.min(window.innerHeight * 0.45, span() * 0.18));

    if (gsap && window.ScrollTrigger) {
      const trigger = window.ScrollTrigger.create({
        trigger: this,
        start: 'top top',
        end: () => `+=${Math.max(1, span() - tail())}`,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progress = self.progress;
          needsRender = true;
        },
        onRefresh: () => {
          needsRender = true;
        },
      });
      const tick = () => {
        if (!needsRender) return;
        needsRender = false;
        render();
      };
      gsap.ticker.add(tick);
      window.addEventListener('resize', () => (needsRender = true), { signal });
      this.cleanups.push(() => {
        trigger.kill();
        gsap.ticker.remove(tick);
      });
      window.addEventListener(
        'load',
        () => {
          window.ScrollTrigger.refresh();
          queueTextures();
        },
        { signal }
      );
    } else {
      const onScroll = () => {
        const top = this.getBoundingClientRect().top + window.scrollY;
        progress = clamp((window.scrollY - top) / Math.max(1, span() - tail()), 0, 1);
        render();
      };
      window.addEventListener('scroll', onScroll, { passive: true, signal });
      window.addEventListener('resize', onScroll, { signal });
      document.addEventListener(
        'shopify:block:select',
        (event) => {
          const index = cards.findIndex((card) => card.contains(event.target));
          if (index < 0) return;
          const top = this.getBoundingClientRect().top + window.scrollY;
          const target = top + (index / Math.max(1, cards.length - 1)) * Math.max(1, span() - tail());
          window.setTimeout(() => window.scrollTo({ top: target, behavior: 'instant' }), 0);
        },
        { signal }
      );
      onScroll();
    }
    render();
  }
}

if (!customElements.get('ritual-deck')) customElements.define('ritual-deck', RitualDeck);
