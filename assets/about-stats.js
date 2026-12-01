import { loadGsap } from 'motion';

class AboutStats extends HTMLElement {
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
    const row = this.querySelector('.about-stats-row');
    const cells = [...this.querySelectorAll('.about-stat-reveal-js')];
    if (!this.isConnected || !row || !cells.length) return;

    const inners = cells.map((cell) => {
      const mask = document.createElement('div');
      const inner = document.createElement('div');
      mask.className = 'stat-mask';
      inner.append(...cell.childNodes);
      mask.appendChild(inner);
      cell.appendChild(mask);
      return inner;
    });

    this.context = gsap.context(() => {
      gsap.set(inners, { yPercent: 110 });
      window.ScrollTrigger.create({
        trigger: row,
        start: 'top 85%',
        once: true,
        onEnter: () => gsap.to(inners, { yPercent: 0, duration: 1, ease: 'power4.out', stagger: 0.12 }),
      });
    }, this);
  }
}

if (!customElements.get('about-stats')) customElements.define('about-stats', AboutStats);
