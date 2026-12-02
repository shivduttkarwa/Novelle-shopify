import { loadGsap, loadSwiper } from 'motion';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const designMode = Boolean(window.Shopify && window.Shopify.designMode);

function entrance(gsap, mobile) {
  const cards = [...mobile.querySelectorAll('.ritual-mobile-card')];
  const pagination = mobile.querySelector('.ritual-swiper-pagination');
  if (!cards.length) return null;
  let played = false;

  cards.forEach((card) => {
    const wrap = card.querySelector('.ritual-mobile-img-wrap');
    const img = card.querySelector('.ritual-mobile-img');
    const content = card.querySelectorAll('.ritual-mobile-title, .ritual-mobile-text');
    if (wrap && !wrap.querySelector('.mosaic-grid')) {
      const grid = document.createElement('div');
      grid.className = 'mosaic-grid';
      for (let i = 0; i < 24; i++) grid.appendChild(document.createElement('span')).className = 'mosaic-tile';
      wrap.appendChild(grid);
    }
    if (img) gsap.set(img, { scale: 1.18, filter: 'blur(8px)', transformOrigin: 'top right' });
    if (content.length) gsap.set(content, { autoAlpha: 0, y: 24 });
  });
  if (pagination) gsap.set(pagination, { autoAlpha: 0, y: 16 });

  let trigger = null;
  const play = () => {
    if (played) return;
    played = true;
    trigger?.kill(false);
    cards.forEach((card, index) => {
      const delay = index * 0.12;
      const mosaic = card.querySelector('.mosaic-grid');
      const tiles = mosaic ? mosaic.querySelectorAll('.mosaic-tile') : [];
      const img = card.querySelector('.ritual-mobile-img');
      const content = card.querySelectorAll('.ritual-mobile-title, .ritual-mobile-text');
      if (tiles.length) {
        gsap.to(tiles, {
          opacity: 0,
          scale: 0.4,
          rotate: () => gsap.utils.random(-18, 18),
          yPercent: () => gsap.utils.random(-80, 80),
          xPercent: () => gsap.utils.random(-80, 80),
          duration: 0.9,
          ease: 'power4.inOut',
          delay,
          stagger: { amount: 0.5, from: 'random' },
          onComplete: () => gsap.set(mosaic, { display: 'none' }),
        });
      }
      if (img) {
        gsap.to(img, {
          scale: 1,
          filter: 'blur(0px)',
          duration: 1.25,
          ease: 'power4.out',
          delay,
          onComplete: () => gsap.set(img, { clearProps: 'filter,transform' }),
        });
      }
      if (content.length) {
        gsap.to(content, {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.12,
          delay: delay + 0.12,
          onComplete: () => gsap.set(content, { clearProps: 'visibility,opacity,transform' }),
        });
      }
    });
    if (pagination) {
      gsap.to(pagination, {
        autoAlpha: 1,
        y: 0,
        duration: 0.55,
        ease: 'power3.out',
        delay: 0.38,
        onComplete: () => gsap.set(pagination, { clearProps: 'visibility,opacity,transform' }),
      });
    }
  };

  trigger = window.ScrollTrigger.create({ trigger: mobile, start: 'top 78%', once: true, onEnter: play, onEnterBack: play });
  window.requestAnimationFrame(() => {
    const rect = mobile.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.82 && rect.bottom > 0) play();
  });
  return () => trigger?.kill(false);
}

export function initMobile(section) {
  const mobile = section.querySelector('.ritual-mobile');
  const el = mobile?.querySelector('.ritual-swiper');
  if (!el) return null;
  let swiper = null;
  let stopEntrance = null;
  let stopped = false;

  (async () => {
    const Swiper = await loadSwiper();
    if (stopped) return;
    swiper = new Swiper(el, {
      effect: 'coverflow',
      centeredSlides: true,
      slidesPerView: 'auto',
      speed: reducedMotion ? 0 : 500,
      grabCursor: true,
      coverflowEffect: { rotate: 24, stretch: 0, depth: 90, modifier: 1, slideShadows: false },
      pagination: { el: mobile.querySelector('.ritual-swiper-pagination'), clickable: true },
    });
    if (!reducedMotion && !designMode) {
      const gsap = await loadGsap(['ScrollTrigger']);
      if (!stopped) stopEntrance = entrance(gsap, mobile);
    }
    swiper.update();
  })().catch((error) => console.error(error));

  const onBlockSelect = (event) => {
    const cards = [...section.querySelectorAll('.ritual-card')];
    const index = cards.findIndex((card) => card.contains(event.target));
    if (index >= 0) swiper?.slideTo(index);
  };
  if (designMode) document.addEventListener('shopify:block:select', onBlockSelect);

  return () => {
    stopped = true;
    document.removeEventListener('shopify:block:select', onBlockSelect);
    stopEntrance?.();
    swiper?.destroy(true, true);
  };
}
