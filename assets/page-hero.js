import { loadGsap, whenPreloaderOpens } from 'motion';

const TIMING = {
  eyebrowAt: 0,
  titleAt: 0.18,
  titleAtNoEyebrow: 0,
  subtitleOverlap: '-=0.55',
  actionOverlap: '-=0.45',
  ribbonOverlap: '-=0.25',
  eyebrowDuration: 0.85,
  titleDuration: 1.05,
  subtitleDuration: 0.7,
  actionDuration: 0.7,
  ribbonDuration: 0.9,
  titleStagger: 0.12,
  titleEase: 'power4.out',
  fadeEase: 'power2.out',
};

const CONFIGS = [
  {
    root: '.page-hero',
    eyebrow: '.page-hero-label',
    title: '.page-hero-h1',
    lines: '.page-hero-line',
    subtitle: '.page-hero-sub',
    action: '.page-hero-cta',
  },
  {
    root: '.shop-hero',
    eyebrow: '.shop-hero-eyebrow',
    title: '.shop-hero-title',
    subtitle: '.shop-hero-desc',
    action: '.shop-hero-inner > .btn, .shop-hero-search',
    ribbon: '.ing-ribbon',
  },
];

export const motionStill = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(window.Shopify && window.Shopify.designMode);

const all = (root, selector) => (selector ? [...root.querySelectorAll(selector)] : []);

function titleLines(title, selector, SplitText) {
  const lines = all(title, selector);
  if (lines.length) return lines;
  if (!SplitText) return [];
  const split = new SplitText(title, { type: 'lines', linesClass: 'si-line', aria: 'none' });
  return split.lines || [];
}

function maskLines(lines) {
  lines.forEach((line) => {
    if (line.parentNode.classList && line.parentNode.classList.contains('si-mask')) return;
    const mask = document.createElement('div');
    mask.className = 'si-mask';
    line.parentNode.insertBefore(mask, line);
    mask.appendChild(line);
  });
}

export async function revealHero(hero) {
  if (hero.dataset.heroReady || motionStill()) return;
  const config = CONFIGS.find((item) => hero.matches(item.root));
  if (!config) return;
  const title = hero.querySelector(config.title);
  if (!title) return;

  const gsap = await loadGsap(['SplitText']);
  if (!hero.isConnected || hero.dataset.heroReady) return;

  const lines = titleLines(title, config.lines, window.SplitText);
  if (!lines.length) {
    title.style.visibility = 'visible';
    return;
  }

  const eyebrows = all(hero, config.eyebrow);
  const subtitles = all(hero, config.subtitle);
  const actions = all(hero, config.action);
  const ribbons = all(hero, config.ribbon);

  maskLines(lines);
  [title, ...eyebrows, ...subtitles, ...actions, ...ribbons].forEach((item) => {
    item.style.visibility = 'visible';
  });

  gsap.set(lines, { yPercent: 110 });
  if (eyebrows.length) gsap.set(eyebrows, { autoAlpha: 0, y: 8, filter: 'blur(5px)' });
  if (subtitles.length) gsap.set(subtitles, { autoAlpha: 0, y: 18 });
  if (actions.length) gsap.set(actions, { autoAlpha: 0, y: 14 });
  if (ribbons.length) gsap.set(ribbons, { autoAlpha: 0 });

  const timeline = gsap.timeline({ paused: true });

  if (eyebrows.length) {
    timeline.to(
      eyebrows,
      { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: TIMING.eyebrowDuration, ease: TIMING.fadeEase },
      TIMING.eyebrowAt
    );
  }

  timeline.to(
    lines,
    { yPercent: 0, duration: TIMING.titleDuration, ease: TIMING.titleEase, stagger: TIMING.titleStagger },
    eyebrows.length ? TIMING.titleAt : TIMING.titleAtNoEyebrow
  );

  if (subtitles.length) {
    timeline.to(subtitles, { autoAlpha: 1, y: 0, duration: TIMING.subtitleDuration, ease: TIMING.fadeEase }, TIMING.subtitleOverlap);
  }
  if (actions.length) {
    timeline.to(actions, { autoAlpha: 1, y: 0, duration: TIMING.actionDuration, ease: TIMING.fadeEase }, TIMING.actionOverlap);
  }
  if (ribbons.length) {
    timeline.to(ribbons, { autoAlpha: 1, duration: TIMING.ribbonDuration, ease: TIMING.fadeEase }, TIMING.ribbonOverlap);
  }

  hero.dataset.heroReady = '1';
  hero.heroTimeline = timeline;
  whenPreloaderOpens(() => timeline.play());
}

class PageHero extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const hero = this.querySelector('.page-hero');
    if (!hero) return;
    this.querySelector('.scroll-down')?.addEventListener(
      'click',
      () => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: window.scrollY + hero.getBoundingClientRect().bottom, behavior: reduced ? 'auto' : 'smooth' });
      },
      { signal: this.controller.signal }
    );
    revealHero(hero).catch((error) => console.error(error));
  }

  disconnectedCallback() {
    this.controller?.abort();
  }
}

class ShopHero extends HTMLElement {
  connectedCallback() {
    revealHero(this).catch((error) => console.error(error));
  }
}

if (!customElements.get('page-hero')) customElements.define('page-hero', PageHero);
if (!customElements.get('shop-hero')) customElements.define('shop-hero', ShopHero);
