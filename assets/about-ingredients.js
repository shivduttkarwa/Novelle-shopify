import { loadGsap } from 'motion';

class AboutIngredients extends HTMLElement {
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
    const grid = this.querySelector('.about-ing-grid');
    const cards = [...this.querySelectorAll('.about-ing-card-reveal-js')];
    if (!this.isConnected || !grid || !cards.length) return;

    this.context = gsap.context(() => {
      gsap.set(cards, { autoAlpha: 0, y: 28 });
      window.ScrollTrigger.create({
        trigger: grid,
        start: 'top 80%',
        once: true,
        onEnter: () => gsap.to(cards, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.14 }),
      });
    }, this);
  }
}

if (!customElements.get('about-ingredients')) customElements.define('about-ingredients', AboutIngredients);
