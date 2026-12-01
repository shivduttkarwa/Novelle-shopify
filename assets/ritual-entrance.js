export function deckEntrance(section, gsap, cards, queueTextures) {
  const desktop = section.querySelector('.ritual-desktop');
  const baseCard = cards[0];
  if (!desktop || !baseCard) return;
  const media = baseCard.querySelector('.ritual-card-media');
  const mediaImg = media?.querySelector('img');
  const body = baseCard.querySelector('.ritual-card-body');
  const content = body ? [...body.children] : [];
  const progressRow = section.querySelector('.ritual-progress-row');
  if (progressRow) content.push(progressRow);
  let mosaic = null;
  let tiles = [];
  let played = false;

  if (media) {
    media.style.overflow = 'hidden';
    mosaic = document.createElement('div');
    mosaic.className = 'mosaic-grid';
    for (let i = 0; i < 24; i++) mosaic.appendChild(document.createElement('span')).className = 'mosaic-tile';
    media.appendChild(mosaic);
    tiles = [...mosaic.children];
  }
  if (mediaImg) gsap.set(mediaImg, { scale: 1.18, filter: 'blur(8px)', transformOrigin: 'top right' });
  if (content.length) gsap.set(content, { autoAlpha: 0, y: 24 });

  let trigger = null;
  const play = () => {
    if (played) return;
    played = true;
    trigger?.kill(false);
    if (tiles.length) {
      gsap.to(tiles, {
        opacity: 0,
        scale: 0.4,
        rotate: () => gsap.utils.random(-18, 18),
        yPercent: () => gsap.utils.random(-80, 80),
        xPercent: () => gsap.utils.random(-80, 80),
        duration: 0.9,
        ease: 'power4.inOut',
        stagger: { amount: 0.65, from: 'random' },
        onComplete: () => gsap.set(mosaic, { display: 'none' }),
      });
    }
    if (mediaImg) {
      gsap.to(mediaImg, {
        scale: 1,
        filter: 'blur(0px)',
        duration: 1.35,
        ease: 'power4.out',
        onComplete: () => {
          gsap.set(mediaImg, { clearProps: 'filter,transform' });
          queueTextures();
        },
      });
    }
    if (content.length) {
      gsap.to(content, {
        autoAlpha: 1,
        y: 0,
        duration: 0.7,
        ease: 'power3.out',
        stagger: 0.12,
        delay: 0.12,
        onComplete: () => gsap.set(content, { clearProps: 'visibility,opacity,transform' }),
      });
    }
  };

  trigger = window.ScrollTrigger.create({ trigger: desktop, start: 'top 60%', once: true, onEnter: play, onEnterBack: play });
  window.requestAnimationFrame(() => {
    const rect = section.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.82 && rect.bottom > 0) play();
  });
  return () => trigger?.kill(false);
}
