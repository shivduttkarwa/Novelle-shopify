const UTILITY_ROOTS = '.cart-page, .account-page, .login-page';
const HERO_ROOTS = '.shop-hero, .page-hero, .policy-hero, .search-hero';

const REVEAL_START = {
  'reveal--fade-js': { y: 30, autoAlpha: 0 },
  'reveal--static-js': { autoAlpha: 0 },
  'reveal--right-js': { x: '15%', autoAlpha: 0 },
  'reveal--left-js': { x: '-15%', autoAlpha: 0 },
  'reveal--card-js': { autoAlpha: 0 },
};

export function initReveal() {
  const { gsap, ScrollTrigger, SplitText } = window;
  if (!gsap || !ScrollTrigger) return;

  const notUtility = (el) => !el.closest(UTILITY_ROOTS);
  const revealStart = (el, whenScrolled) => () => (el.getBoundingClientRect().top < window.innerHeight ? 'top bottom' : whenScrolled);

  if (SplitText) {
    document.querySelectorAll('.split-js').forEach((el) => {
      if (el.classList.contains('split--chars-js')) {
        new SplitText(el, { type: 'chars,lines', linesClass: 'st-line', charsClass: 'st-char', aria: 'none' });
      } else {
        new SplitText(el, { type: 'lines', linesClass: 'st-line', aria: 'none' });
      }
    });
  }

  const setRevealStart = (els) => {
    Object.keys(REVEAL_START).forEach((cls) => {
      const match = els.filter((el) => el.classList.contains(cls));
      if (match.length) gsap.set(match, REVEAL_START[cls]);
    });
  };

  setRevealStart(gsap.utils.toArray('[class*="reveal--"]').filter(notUtility));

  const lines = gsap.utils.toArray('.reveal--text-js.split--lines-js .st-line').filter(notUtility);
  const chars = gsap.utils.toArray('.reveal--text-js.split--chars-js .st-char').filter(notUtility);
  if (lines.length) gsap.set(lines, { y: 30, autoAlpha: 0 });
  if (chars.length) gsap.set(chars, { autoAlpha: 0 });

  const animateDef = (el, index, isStatic) => {
    const ease = 'power1.out';
    const delay = index * 0.1 + (parseFloat(el.dataset.revealDelay) || 0);
    if (!isStatic) gsap.to(el, { x: 0, y: 0, duration: 0.7, ease, delay });
    gsap.to(el, { autoAlpha: 1, duration: 0.5, ease, delay: delay + 0.1 });
  };

  const animateBatch = (batch) => {
    batch.forEach((el, index) => {
      if (el.classList.contains('reveal--clip-js')) {
        gsap.fromTo(
          el,
          { '--clip': '100%' },
          { '--clip': '0%', duration: 1.1, ease: 'power3.out', delay: index * 0.2, onComplete: () => el.classList.add('clip-done') }
        );
        return;
      }

      if (el.classList.contains('reveal--text-js')) {
        const elChars = el.querySelectorAll('.st-char');
        const elLines = el.querySelectorAll('.st-line');
        const delay = index * 0.1;
        if (elChars.length) {
          gsap.to(elChars, { autoAlpha: 1, duration: 0.4, ease: 'power3.inOut', stagger: 0.05, delay });
        } else if (elLines.length) {
          gsap.to(elLines, { y: 0, duration: 0.6, ease: 'power1.out', stagger: 0.15, delay });
          gsap.to(elLines, { autoAlpha: 1, duration: 0.5, ease: 'power1.out', stagger: 0.15, delay: delay + 0.1 });
        } else {
          animateDef(el, index, false);
        }
        return;
      }

      if (el.classList.contains('reveal--card-js')) {
        const flatRow = Boolean(el.closest('.shop-layout[data-cols="list"]'));
        gsap.fromTo(el, flatRow ? { y: 24, autoAlpha: 0 } : { x: 120, y: 50, rotate: -10, autoAlpha: 0 }, {
          x: 0,
          y: 0,
          rotate: 0,
          autoAlpha: 1,
          duration: flatRow ? 0.7 : 1.8,
          ease: flatRow ? 'power2.out' : 'expo.out',
          delay: index * (flatRow ? 0.06 : 0.12) + (parseFloat(el.dataset.revealDelay) || 0),
          onComplete: () => gsap.set(el, { clearProps: 'transform' }),
        });
        return;
      }

      animateDef(el, index, el.classList.contains('reveal--static-js'));
    });
  };

  const heroGate = (el) => {
    const page = el.closest('#MainContent');
    const hero = page ? page.querySelector(HERO_ROOTS) : null;
    return hero && !hero.contains(el) ? hero : null;
  };

  const heroWait = (hero) => {
    const timeline = hero && hero.heroTimeline;
    if (!timeline) return 0;
    const mobileAt = window.matchMedia('(max-width: 767px)').matches ? 0.38 : 0.72;
    const at = parseFloat(hero.dataset.revealGateAt) || mobileAt;
    return Math.max(0, at - timeline.time());
  };

  const animateAfterHero = (batch, attempt = 0) => {
    const immediate = [];
    const gated = [];
    let retry = false;
    let wait = 0;

    batch.forEach((el) => {
      const hero = heroGate(el);
      if (!hero) {
        immediate.push(el);
        return;
      }
      gated.push(el);
      if (!hero.heroTimeline && !hero.dataset.heroReady) {
        retry = true;
        return;
      }
      wait = Math.max(wait, heroWait(hero));
    });

    if (immediate.length) animateBatch(immediate);
    if (!gated.length) return;
    if (retry && attempt < 10) {
      window.requestAnimationFrame(() => animateAfterHero(gated, attempt + 1));
      return;
    }
    if (wait > 0.08) {
      gsap.delayedCall(wait, () => animateBatch(gated));
      return;
    }
    animateBatch(gated);
  };

  window.themeReveal = (nodes) => {
    let targets = [];
    Array.prototype.forEach.call(nodes || [], (node) => {
      if (node.classList && node.classList.contains('reveal-js')) targets.push(node);
      if (node.querySelectorAll) targets.push(...node.querySelectorAll('.reveal-js'));
    });
    targets = targets.filter(notUtility);
    if (!targets.length) return;
    setRevealStart(targets);
    ScrollTrigger.batch(targets, { start: 'top bottom-=50', once: true, onEnter: animateBatch });
    ScrollTrigger.refresh();
  };

  const targets = gsap.utils.toArray('.reveal-js:not(.reveal--hero-js)').filter(notUtility);
  if (targets.length) ScrollTrigger.batch(targets, { start: 'top bottom-=50', once: true, onEnter: animateAfterHero });
  ScrollTrigger.batch('.reveal--hero-js', { start: 'top bottom', once: true, onEnter: animateBatch });

  document.querySelectorAll('.parallax-js').forEach((el) => {
    const value = parseFloat(el.dataset.parallaxValue) || 15;
    const scrub = parseFloat(el.dataset.parallaxScrub) || 1;
    const trigger = {
      trigger: el,
      start: el.dataset.parallaxTriggerStart || 'top bottom',
      end: el.dataset.parallaxTriggerEnd || 'bottom top',
      scrub,
    };
    const reverse = el.classList.contains('parallax--reverse-js');

    if (el.classList.contains('parallax--img-js')) {
      el.style.height = `calc(100% + ${value}%)`;
      el.style.top = `-${value / 2}%`;
      gsap.to(el, { yPercent: reverse ? value : -value, ease: 'none', scrollTrigger: trigger });
    } else if (el.classList.contains('parallax--x-js')) {
      gsap.to(el, { xPercent: reverse ? -value : value, ease: 'none', scrollTrigger: trigger });
    } else if (el.classList.contains('parallax--scale-js')) {
      gsap.to(el, { scale: 1 + value / 100, ease: 'none', scrollTrigger: trigger });
    } else {
      gsap.to(el, { yPercent: reverse ? -value : value, ease: 'none', scrollTrigger: trigger });
    }
  });

  document.querySelectorAll('.parallax-wrap-js').forEach((wrap) => {
    const img = wrap.querySelector('.parallax--hero-js');
    if (!img) return;
    gsap.to(img, {
      yPercent: parseFloat(img.dataset.parallaxValue) || 20,
      ease: 'none',
      scrollTrigger: { trigger: wrap, start: 'top top', end: 'bottom top', scrub: true },
    });
  });

  document.querySelectorAll('.section-intro-js:not(.section-intro--static-reveal)').forEach((intro) => {
    const eyebrow = intro.querySelector('.eyebrow');
    const title = intro.querySelector('.section-title');
    const desc = intro.querySelector('.section-desc');
    if (!title) return;

    let titleTargets;
    if (SplitText) {
      const split = new SplitText(title, { type: 'lines', linesClass: 'si-line' });
      split.lines.forEach((line) => {
        const mask = document.createElement('div');
        mask.className = 'si-mask';
        line.parentNode.insertBefore(mask, line);
        mask.appendChild(line);
      });
      titleTargets = split.lines;
    } else {
      const mask = document.createElement('div');
      mask.className = 'si-mask';
      title.parentNode.insertBefore(mask, title);
      mask.appendChild(title);
      titleTargets = [title];
    }

    gsap.set(titleTargets, { yPercent: 110 });
    gsap.set(title, { visibility: 'visible' });
    if (eyebrow) gsap.set(eyebrow, { autoAlpha: 0, y: 8, filter: 'blur(5px)' });
    if (desc) gsap.set(desc, { autoAlpha: 0 });

    const timeline = gsap.timeline({
      scrollTrigger: { trigger: intro, start: revealStart(intro, 'top 65%'), once: true },
      defaults: { ease: 'power4.out' },
    });
    if (eyebrow) timeline.to(eyebrow, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.85, ease: 'power3.out' }, 0);
    timeline.to(titleTargets, { yPercent: 0, duration: 1.05, stagger: SplitText ? 0.12 : 0 }, eyebrow ? 0.18 : 0);
    if (desc) timeline.to(desc, { autoAlpha: 1, duration: 0.7, ease: 'power2.out' }, '-=0.55');
  });
}
