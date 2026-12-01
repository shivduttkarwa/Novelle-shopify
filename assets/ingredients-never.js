import { loadGsap } from 'motion';

class IngredientsNever extends HTMLElement {
  connectedCallback() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || (window.Shopify && window.Shopify.designMode)) return;
    this.animate().catch((error) => console.error(error));
  }

  disconnectedCallback() {
    this.context?.revert();
  }

  async animate() {
    const gsap = await loadGsap(['ScrollTrigger']);
    if (!this.isConnected) return;

    this.context = gsap.context(() => {
      const list = this.querySelector('[data-ing-never]');
      const items = gsap.utils.toArray('.ing-never-item', list);
      if (items.length) {
        gsap.from(items, {
          autoAlpha: 0,
          y: 18,
          duration: 0.7,
          ease: 'power2.out',
          stagger: 0.055,
          scrollTrigger: { trigger: list, start: 'top 85%', once: true },
        });
      }

      const mark = this.querySelector('.ing-never-mark');
      if (mark) {
        gsap.fromTo(
          mark,
          { xPercent: 6 },
          { xPercent: -6, ease: 'none', scrollTrigger: { trigger: this, start: 'top bottom', end: 'bottom top', scrub: true } }
        );
      }
    }, this);
  }
}

if (!customElements.get('ingredients-never')) customElements.define('ingredients-never', IngredientsNever);
