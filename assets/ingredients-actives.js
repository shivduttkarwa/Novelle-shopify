import { loadGsap } from 'motion';

class IngredientsActives extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(hover: hover)').matches) this.querySelectorAll('.ing-card').forEach((card) => this.spotlight(card));
    if (window.Shopify && window.Shopify.designMode) return;
    if (window.matchMedia('(min-width: 992px)').matches) this.depth().catch((error) => console.error(error));
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.context?.revert();
  }

  spotlight(card) {
    const media = card.querySelector('.ing-card-media');
    if (!media) return;
    const { signal } = this.controller;
    let frame = 0;
    let pointer = null;

    const apply = () => {
      frame = 0;
      if (!pointer) return;
      const box = media.getBoundingClientRect();
      if (!box.width || !box.height) return;
      media.style.setProperty('--ing-mx', `${(((pointer.x - box.left) / box.width) * 100).toFixed(2)}%`);
      media.style.setProperty('--ing-my', `${(((pointer.y - box.top) / box.height) * 100).toFixed(2)}%`);
    };

    card.addEventListener(
      'pointermove',
      (event) => {
        pointer = { x: event.clientX, y: event.clientY };
        if (!frame) frame = window.requestAnimationFrame(apply);
      },
      { signal }
    );

    card.addEventListener(
      'pointerleave',
      () => {
        if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
        }
        pointer = null;
        media.style.removeProperty('--ing-mx');
        media.style.removeProperty('--ing-my');
      },
      { signal }
    );
  }

  async depth() {
    const gsap = await loadGsap(['ScrollTrigger']);
    if (!this.isConnected) return;
    const drift = [16, -28, 10];

    this.context = gsap.context(() => {
      gsap.utils.toArray('.ing-card', this).forEach((card, i) => {
        const amp = drift[i % drift.length];
        const scrollTrigger = { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true };
        gsap.fromTo(card, { y: -amp }, { y: amp, ease: 'none', force3D: false, scrollTrigger });
        const ghost = card.querySelector('.ing-card-ghost');
        if (ghost) gsap.fromTo(ghost, { yPercent: 26 }, { yPercent: -26, ease: 'none', scrollTrigger: { ...scrollTrigger } });
      });
    }, this);
  }
}

if (!customElements.get('ingredients-actives')) customElements.define('ingredients-actives', IngredientsActives);
