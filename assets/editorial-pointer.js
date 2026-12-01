const SWIPE_THRESHOLD = 40;

export function bindPointer(slider, signal) {
  const cursor = slider.querySelector('[data-editorial-cursor]');
  const button = slider.querySelector('[data-editorial-button]');
  const mouse = { x: -1, y: -1 };
  let touch = { x: 0, y: 0, dx: 0 };
  let blocked = false;
  let side = 'right';

  const inside = () => {
    const box = slider.getBoundingClientRect();
    return mouse.x >= box.left && mouse.x <= box.right && mouse.y >= box.top && mouse.y <= box.bottom;
  };

  const hide = () => cursor?.classList.remove('is-visible', 'is-left', 'is-right');

  const move = (event) => {
    if (!cursor) return;
    if (blocked || event.target.closest?.('.editorial-card-button')) {
      hide();
      return;
    }
    const box = slider.getBoundingClientRect();
    const isLeft = event.clientX - box.left < box.width / 2;
    if ((isLeft && slider.atStart()) || (!isLeft && slider.atEnd())) {
      hide();
      slider.classList.add('is-cursor-default');
      return;
    }
    slider.classList.remove('is-cursor-default');
    side = isLeft ? 'left' : 'right';
    cursor.style.left = `${event.clientX - box.left}px`;
    cursor.style.top = `${event.clientY - box.top}px`;
    cursor.classList.add('is-visible');
    cursor.classList.toggle('is-left', isLeft);
    cursor.classList.toggle('is-right', !isLeft);
  };

  const refresh = () => {
    if (mouse.x >= 0 && inside()) move({ clientX: mouse.x, clientY: mouse.y, target: slider });
  };

  document.addEventListener(
    'mousemove',
    (event) => {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
    },
    { passive: true, signal }
  );
  window.addEventListener(
    'scroll',
    () => {
      if (mouse.x < 0) return;
      if (inside()) refresh();
      else hide();
    },
    { passive: true, signal }
  );
  slider.addEventListener('mousemove', move, { signal });
  slider.addEventListener(
    'mouseleave',
    () => {
      hide();
      slider.classList.remove('is-cursor-default');
    },
    { signal }
  );
  button?.addEventListener(
    'mouseenter',
    () => {
      blocked = true;
      hide();
    },
    { signal }
  );
  button?.addEventListener(
    'mouseleave',
    () => {
      blocked = false;
    },
    { signal }
  );

  slider.addEventListener(
    'click',
    (event) => {
      if (touch.swiping) return;
      if (event.target.closest('.editorial-card-button, .slider-nav, [data-direction]')) return;
      slider.go(side === 'left' ? 'prev' : 'next');
    },
    { signal }
  );

  slider.addEventListener(
    'touchstart',
    (event) => {
      if (event.touches.length !== 1) return;
      touch = { x: event.touches[0].clientX, y: event.touches[0].clientY, dx: 0, swiping: false };
    },
    { passive: true, signal }
  );
  slider.addEventListener(
    'touchmove',
    (event) => {
      if (event.touches.length !== 1) return;
      touch.dx = event.touches[0].clientX - touch.x;
      const dy = event.touches[0].clientY - touch.y;
      if (!touch.swiping && Math.abs(touch.dx) > 10 && Math.abs(touch.dx) > Math.abs(dy)) touch.swiping = true;
    },
    { passive: true, signal }
  );
  slider.addEventListener(
    'touchend',
    (event) => {
      if (event.target.closest('.editorial-card-button, .slider-nav')) return;
      if (touch.swiping && Math.abs(touch.dx) > SWIPE_THRESHOLD) slider.go(touch.dx < 0 ? 'next' : 'prev');
      window.setTimeout(() => {
        touch.swiping = false;
      }, 300);
    },
    { signal }
  );

  return { refresh };
}
