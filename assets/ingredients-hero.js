import { loadGsap } from 'motion';
import { revealHero, motionStill } from 'page-hero';

const RIBBON_SPEED = 38;

class IngredientsHero extends HTMLElement {
  connectedCallback() {
    this.hero = this.querySelector('.shop-hero');
    if (!this.hero) return;
    this.controller = new AbortController();


    this.ribbon = this.hero.querySelector('.ing-ribbon');
    if (this.ribbon) this.watchRibbon();

    revealHero(this.hero).catch((error) => console.error(error));
    if (!motionStill()) this.drift().catch((error) => console.error(error));
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.observer?.disconnect();
    this.context?.revert();
  }

  watchRibbon() {
    const retune = () => this.tuneRibbon();
    retune();
    document.fonts?.ready.then(retune).catch(() => {});
    if (typeof ResizeObserver === 'function') {
      this.observer = new ResizeObserver(retune);
      this.observer.observe(this.ribbon);
    } else {
      window.addEventListener('resize', retune, { signal: this.controller.signal });
    }
  }

  tuneRibbon() {
    const track = this.ribbon.querySelector('.ing-ribbon-track');
    const master = track && track.querySelector('.ing-ribbon-seg');
    if (!master) return;

    const segWidth = master.getBoundingClientRect().width;
    const frameWidth = this.ribbon.getBoundingClientRect().width;
    if (segWidth < 1 || frameWidth < 1) return;

    const perHalf = Math.max(1, Math.ceil((frameWidth + 1) / segWidth));
    const needed = perHalf * 2;

    while (track.children.length > needed) track.lastElementChild.remove();
    while (track.children.length < needed) track.appendChild(master.cloneNode(true));

    const duration = `${((perHalf * segWidth) / RIBBON_SPEED).toFixed(2)}s`;
    if (track.style.getPropertyValue('--ribbon-duration') !== duration) {
      track.style.setProperty('--ribbon-duration', duration);
    }
  }

  async drift() {
    const gsap = await loadGsap(['ScrollTrigger']);
    const inner = this.hero.querySelector('.shop-hero-inner');
    if (!this.isConnected || !inner) return;
    this.context = gsap.context(() => {
      gsap.to(inner, {
        yPercent: 26,
        autoAlpha: 0.15,
        ease: 'none',
        scrollTrigger: { trigger: this.hero, start: 'top top', end: 'bottom top', scrub: true },
      });
    }, this);
  }
}

if (!customElements.get('ingredients-hero')) customElements.define('ingredients-hero', IngredientsHero);
