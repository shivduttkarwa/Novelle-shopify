import { loadGsap } from 'motion';

class AboutManifesto extends HTMLElement {
  connectedCallback() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || (window.Shopify && window.Shopify.designMode)) return;
    this.animate().catch((error) => console.error(error));
  }

  disconnectedCallback() {
    this.context?.revert();
  }

  async animate() {
    const gsap = await loadGsap(['ScrollTrigger', 'SplitText']);
    const quote = this.querySelector('.about-manifesto-q');
    const cite = this.querySelector('.about-manifesto-cite');
    if (!this.isConnected || !quote || !window.SplitText) return;

    this.context = gsap.context(() => {
      const split = new window.SplitText(quote, { type: 'lines', linesClass: 'si-line' });
      split.lines.forEach((line) => {
        const mask = document.createElement('div');
        mask.className = 'si-mask';
        line.parentNode.insertBefore(mask, line);
        mask.appendChild(line);
      });

      gsap.set(split.lines, { yPercent: 110 });
      gsap.set(quote, { visibility: 'visible' });
      if (cite) gsap.set(cite, { autoAlpha: 0, y: 8 });

      window.ScrollTrigger.create({
        trigger: quote,
        start: () => (quote.getBoundingClientRect().top < window.innerHeight ? 'top bottom' : 'top 80%'),
        once: true,
        onEnter: () => {
          const timeline = gsap.timeline();
          timeline.to(split.lines, { yPercent: 0, duration: 1, ease: 'power4.out', stagger: 0.16 });
          if (cite) timeline.to(cite, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, '-=0.2');
        },
      });
    }, this);
  }
}

if (!customElements.get('about-manifesto')) customElements.define('about-manifesto', AboutManifesto);
