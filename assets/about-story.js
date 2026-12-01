import { loadGsap } from 'motion';

class AboutStory extends HTMLElement {
  connectedCallback() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || (window.Shopify && window.Shopify.designMode)) return;
    this.animate().catch((error) => console.error(error));
  }

  disconnectedCallback() {
    this.context?.revert();
    this.grid?.remove();
  }

  async animate() {
    const gsap = await loadGsap(['ScrollTrigger']);
    if (!this.isConnected) return;
    const { ScrollTrigger } = window;

    this.context = gsap.context(() => {
      const pin = this.querySelector('.about-story-img-pin');
      if (pin && pin.querySelector('img')) {
        const grid = document.createElement('div');
        grid.className = 'mosaic-grid';
        for (let i = 0; i < 24; i += 1) {
          const tile = document.createElement('span');
          tile.className = 'mosaic-tile';
          grid.appendChild(tile);
        }
        pin.appendChild(grid);
        this.grid = grid;

        ScrollTrigger.create({
          trigger: pin,
          start: 'top 80%',
          once: true,
          onEnter: () => {
            pin.style.overflow = 'visible';
            gsap.to(grid.querySelectorAll('.mosaic-tile'), {
              opacity: 0,
              scale: 0.4,
              rotate: () => gsap.utils.random(-18, 18),
              yPercent: () => gsap.utils.random(-80, 80),
              xPercent: () => gsap.utils.random(-80, 80),
              duration: 0.9,
              ease: 'power4.inOut',
              stagger: { amount: 0.65, from: 'random' },
              onComplete: () => {
                gsap.set(grid, { display: 'none' });
                pin.style.overflow = 'hidden';
              },
            });
          },
        });
      }

      this.querySelectorAll('.about-story-panel-js').forEach((panel) => {
        const children = [...panel.children];
        if (!children.length) return;
        gsap.set(children, { autoAlpha: 0, y: 24 });
        ScrollTrigger.create({
          trigger: panel,
          start: 'top 65%',
          once: true,
          onEnter: () => gsap.to(children, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.12 }),
        });
      });

      const fill = this.querySelector('.about-story-rail-js');
      if (fill) {
        gsap.to(fill, {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: { trigger: this.querySelector('.about-story-text-col'), start: 'top 75%', end: 'bottom 40%', scrub: 0.4 },
        });
      }
    }, this);
  }
}

if (!customElements.get('about-story')) customElements.define('about-story', AboutStory);
