import { loadGsap } from 'motion';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const designMode = Boolean(window.Shopify && window.Shopify.designMode);
const MOSAIC_TILES = 24;

class CuratedGlow extends HTMLElement {
  connectedCallback() {
    this.tiles = [...this.querySelectorAll('.curated-tile')];
    if (!this.tiles.length) return;
    this.triggers = [];
    if (!reducedMotion && !designMode) this.mosaic();
    this.bootGl();
  }

  disconnectedCallback() {
    this.triggers.forEach((trigger) => trigger.kill());
    this.triggers = [];
    this.renderer?.destroy();
    this.renderer = null;
  }

  async mosaic() {
    let gsap;
    try {
      gsap = await loadGsap(['ScrollTrigger']);
    } catch (error) {
      return;
    }
    if (!this.isConnected) return;

    const images = this.querySelectorAll('.curated-image');
    gsap.set(images, { scale: 1.18, filter: 'blur(8px)' });

    this.tiles.forEach((tile, index) => {
      const grid = document.createElement('div');
      grid.className = 'mosaic-grid';
      for (let i = 0; i < MOSAIC_TILES; i++) {
        const span = document.createElement('span');
        span.className = 'mosaic-tile';
        grid.appendChild(span);
      }
      tile.appendChild(grid);

      const pieces = grid.querySelectorAll('.mosaic-tile');
      const image = tile.querySelector('.curated-image');
      const delay = index * 0.55;

      this.triggers.push(
        window.ScrollTrigger.create({
          trigger: tile,
          start: 'top 80%',
          once: true,
          onEnter: () => {
            gsap.to(pieces, {
              opacity: 0,
              scale: 0.4,
              rotate: () => gsap.utils.random(-18, 18),
              yPercent: () => gsap.utils.random(-80, 80),
              xPercent: () => gsap.utils.random(-80, 80),
              duration: 0.9,
              ease: 'power4.inOut',
              delay,
              stagger: { amount: 0.65, from: 'random' },
              onComplete: () => gsap.set(grid, { display: 'none' }),
            });
            if (image) gsap.to(image, { scale: 1, filter: 'blur(0px)', duration: 1.35, ease: 'power4.out', delay });
          },
        })
      );
    });
  }

  async bootGl() {
    const supports = window.matchMedia('(min-width: 1025px) and (hover: hover) and (pointer: fine)');
    if (!supports.matches || reducedMotion) return;
    try {
      const { CuratedGl } = await import('curated-gl');
      if (!this.isConnected) return;
      this.renderer = new CuratedGl(this, supports);
    } catch (error) {
      console.error(error);
    }
  }
}

if (!customElements.get('curated-glow')) customElements.define('curated-glow', CuratedGlow);
