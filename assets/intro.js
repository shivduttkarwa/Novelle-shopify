import { markIntroDone, whenPreloaderOpens } from 'motion';

export function runIntro() {
  const gsap = window.gsap;
  const header = document.querySelector('.header');
  if (!header) {
    markIntroDone();
    return;
  }

  const logo = document.querySelector('.header-logo');
  const navItems = document.querySelectorAll('.nav-list > li');
  const actions = document.querySelectorAll('.header-actions > *');
  const hero = document.querySelector('.hero');
  const heroTitle = document.querySelector('.hero-title');
  const heroText = document.querySelector('.hero-panel-text');
  const heroLabel = document.querySelector('.hero-label');
  const rail = document.querySelector('.subtitles');
  const bleed = 48;
  const railClip = (right) => `inset(-${bleed}px ${right}px -${bleed}px -${bleed}px)`;
  const ctaWrap = document.querySelector('.cta-wrap');

  if (logo) gsap.set(logo, { autoAlpha: 0 });
  if (navItems.length) gsap.set(navItems, { autoAlpha: 0 });
  if (actions.length) gsap.set(actions, { autoAlpha: 0 });

  if (hero) {
    if (heroTitle) gsap.set(heroTitle, { autoAlpha: 0, y: 34 });
    if (heroText) gsap.set(heroText, { autoAlpha: 0, y: 24 });
    if (heroLabel) gsap.set(heroLabel, { clipPath: 'inset(0% 0% 0% 100%)', autoAlpha: 0 });
    if (rail) gsap.set(rail, { clipPath: railClip(rail.offsetWidth + bleed) });
    if (ctaWrap) gsap.set(ctaWrap, { autoAlpha: 0 });
  }

  const tl = gsap.timeline({ paused: true, delay: 0.05, defaults: { ease: 'power3.out' }, onComplete: markIntroDone });

  if (logo) tl.to(logo, { autoAlpha: 1, duration: 0.4, ease: 'power2.out' }, 0.1);
  if (navItems.length) tl.to(navItems, { autoAlpha: 1, duration: 0.35, ease: 'power2.out', stagger: 0.04 }, 0.15);
  if (actions.length) tl.to(actions, { autoAlpha: 1, duration: 0.3, ease: 'power2.out', stagger: 0.03 }, 0.18);

  if (hero) {
    if (heroTitle) {
      tl.to(
        heroTitle,
        { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out', onComplete: () => gsap.set(heroTitle, { clearProps: 'transform' }) },
        0.5
      );
    }
    if (heroText) {
      tl.to(
        heroText,
        { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', onComplete: () => gsap.set(heroText, { clearProps: 'transform' }) },
        0.72
      );
    }
    if (heroLabel) {
      tl.to(
        heroLabel,
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          autoAlpha: 1,
          duration: 1.0,
          ease: 'power4.out',
          onComplete: () => gsap.set(heroLabel, { clearProps: 'clipPath' }),
        },
        1.05
      );
    }
    if (rail) {
      tl.set(rail, { autoAlpha: 1 }, 1.15);
      tl.to(
        rail,
        {
          clipPath: railClip(-bleed),
          duration: 1.3,
          ease: 'power3.inOut',
          onComplete: () => gsap.set(rail, { clearProps: 'clipPath' }),
        },
        1.15
      );
    }
    if (ctaWrap) tl.to(ctaWrap, { autoAlpha: 1, duration: 1.0, ease: 'power2.out' }, 1.55);
  }

  whenPreloaderOpens(() => tl.play());
}
