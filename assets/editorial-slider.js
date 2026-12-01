import { loadGsap } from 'motion';

const CARD_FADE_MS = 560;
const NUMBER_EXIT_MS = 250;
const STATES = ['is-active', 'is-prev', 'is-next', 'is-hidden-left', 'is-hidden-right'];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const designMode = Boolean(window.Shopify && window.Shopify.designMode);

class EditorialSlider extends HTMLElement {
  connectedCallback() {
    try {
      this.data = JSON.parse(this.querySelector('[data-editorial-slides]')?.textContent || '[]');
    } catch (error) {
      this.data = [];
    }
    if (!this.data.length) return;

    this.controller = new AbortController();
    const { signal } = this.controller;
    this.slides = [...this.querySelectorAll('.editorial-slide')];
    this.card = this.querySelector('[data-editorial-card]');
    this.number = this.querySelector('[data-editorial-number]');
    this.text = this.querySelector('[data-editorial-text]');
    this.product = this.querySelector('[data-editorial-product]');
    this.price = this.querySelector('[data-editorial-price]');
    this.button = this.querySelector('[data-editorial-button]');
    this.buttonLabel = this.button?.querySelector('.editorial-card-button-label');
    this.dots = [...this.querySelectorAll('[data-slider-dot]')];
    this.active = 0;
    this.animations = [];

    this.bind(signal);
    this.updateSlides();
    this.updateButtons();

    window.requestAnimationFrame(() => {
      this.classList.remove('is-loading');
      this.entrance();
    });
  }

  disconnectedCallback() {
    this.controller?.abort();
    window.clearTimeout(this.cardTimer);
    window.clearTimeout(this.numberTimer);
    this.clearZoom();
    this.observer?.disconnect();
  }

  bind(signal) {
    import('editorial-pointer')
      .then(({ bindPointer }) => {
        if (!signal.aborted) this.pointer = bindPointer(this, signal);
      })
      .catch(() => {});

    this.querySelectorAll('[data-direction]').forEach((button) => {
      button.addEventListener(
        'click',
        (event) => {
          event.stopPropagation();
          this.go(button.dataset.direction);
        },
        { signal }
      );
    });
    this.dots.forEach((dot) => {
      dot.addEventListener(
        'click',
        (event) => {
          event.stopPropagation();
          this.goToIndex(Number(dot.dataset.sliderDot));
        },
        { signal }
      );
    });

    this.addEventListener(
      'shopify:block:select',
      (event) => {
        const slide = event.target.closest('.editorial-slide');
        if (slide) this.goToIndex(Number(slide.dataset.index));
      },
      { signal }
    );
  }

  atStart() {
    return this.active <= 0;
  }

  atEnd() {
    return this.active >= this.data.length - 1;
  }

  updateSlides() {
    this.slides.forEach((slide) => {
      const delta = Number(slide.dataset.index) - this.active;
      slide.classList.remove(...STATES);
      if (delta === 0) slide.classList.add('is-active');
      else if (delta === -1) slide.classList.add('is-prev');
      else if (delta === 1) slide.classList.add('is-next');
      else slide.classList.add(delta < 0 ? 'is-hidden-left' : 'is-hidden-right');
    });
  }

  updateNumber(slide) {
    const number = this.number;
    if (!number) return;
    window.clearTimeout(this.numberTimer);
    number.classList.remove('is-entering');
    number.classList.add('is-changing');
    this.numberTimer = window.setTimeout(() => {
      number.textContent = slide.number;
      number.classList.remove('is-changing');
      number.classList.add('is-entering');
      requestAnimationFrame(() => requestAnimationFrame(() => number.classList.remove('is-entering')));
    }, NUMBER_EXIT_MS);
  }

  updateCard() {
    const slide = this.data[this.active];
    const card = this.card;
    if (!card || !slide) return;
    if (this.cardHandler) card.removeEventListener('transitionend', this.cardHandler);
    window.clearTimeout(this.cardTimer);
    card.classList.add('is-changing');
    this.updateNumber(slide);

    const swap = (event) => {
      if (event && (event.target !== card || event.propertyName !== 'opacity')) return;
      card.removeEventListener('transitionend', this.cardHandler);
      window.clearTimeout(this.cardTimer);
      this.cardHandler = null;

      if (this.text) this.text.textContent = slide.text;
      if (this.product) {
        this.product.textContent = slide.name || '';
        this.product.hidden = !slide.name;
      }
      if (this.price) {
        this.price.innerHTML = slide.price || '';
        this.price.hidden = !slide.price;
      }
      if (this.button) {
        if (slide.url) this.button.setAttribute('href', slide.url);
        if (this.buttonLabel && slide.cta) this.buttonLabel.textContent = slide.cta;
        if (slide.name) this.button.setAttribute('aria-label', `${slide.cta || ''}: ${slide.name}`);
        else this.button.removeAttribute('aria-label');
      }
      requestAnimationFrame(() => card.classList.remove('is-changing'));
    };

    this.cardHandler = swap;
    card.addEventListener('transitionend', swap);
    this.cardTimer = window.setTimeout(swap, CARD_FADE_MS);
  }

  clearZoom() {
    this.animations.forEach((animation) => {
      try {
        animation.cancel();
      } catch (error) {
        return;
      }
    });
    this.animations = [];
  }

  zoom(index) {
    this.clearZoom();
    if (reducedMotion) return;
    const inner = this.querySelector(`.editorial-slide[data-index="${index}"] .editorial-slide-inner`);
    if (!inner) return;
    this.animations.push(
      inner.animate(
        [{ transform: 'translate3d(0, 0, 0) scale(1.16)' }, { transform: 'translate3d(0, 0, 0) scale(1)' }],
        { duration: 1280, easing: 'cubic-bezier(0.19, 1, 0.22, 1)', fill: 'both' }
      )
    );
  }

  updateButtons() {
    this.dots.forEach((dot, index) => {
      dot.classList.toggle('is-active', index === this.active);
      dot.setAttribute('aria-current', index === this.active ? 'true' : 'false');
    });
    const atStart = this.active <= 0;
    const atEnd = this.active >= this.data.length - 1;
    this.querySelectorAll('[data-direction="prev"]').forEach((button) => {
      button.disabled = atStart;
      button.classList.toggle('is-disabled', atStart);
    });
    this.querySelectorAll('[data-direction="next"]').forEach((button) => {
      button.disabled = atEnd;
      button.classList.toggle('is-disabled', atEnd);
    });
  }

  goToIndex(index) {
    if (index === this.active || index < 0 || index >= this.data.length) return;
    this.go(index > this.active ? 'next' : 'prev', index);
  }

  go(direction, target) {
    if (direction === 'prev' && this.active <= 0) return;
    if (direction === 'next' && this.active >= this.data.length - 1) return;
    this.active = typeof target === 'number' ? target : this.active + (direction === 'next' ? 1 : -1);
    this.number?.classList.toggle('is-reverse', direction === 'prev');
    this.updateSlides();
    requestAnimationFrame(() => {
      this.zoom(this.active);
      this.updateCard();
      this.updateButtons();
      this.pointer?.refresh();
    });
  }

  async entrance() {
    if (reducedMotion || designMode) return;
    const visible = [...this.querySelectorAll('.editorial-slide.is-prev, .editorial-slide.is-active, .editorial-slide.is-next')];
    if (!visible.length) return;
    let gsap;
    try {
      gsap = await loadGsap();
    } catch (error) {
      return;
    }
    if (!this.isConnected) return;
    gsap.set(visible, { autoAlpha: 0 });
    this.observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        gsap.to(visible, { autoAlpha: 1, duration: 1.0, ease: 'power2.out', stagger: 0.15 });
        this.observer.disconnect();
      },
      { threshold: 0.35 }
    );
    this.observer.observe(this);
  }
}

if (!customElements.get('editorial-slider')) customElements.define('editorial-slider', EditorialSlider);
