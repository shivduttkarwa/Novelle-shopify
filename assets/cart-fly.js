import { holdCount } from 'cart';

const SCOPES ='.lp-card, .best-card, .search-result, .pdp-hero-inner, .spot-stage, .fullcta-spot-card, [data-fly-scope]';

function canFly() {
  return typeof Element.prototype.animate === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function cartTrigger() {
  return document.querySelector('[data-cart-trigger]');
}

function cardImage(trigger) {
  const scope = trigger.closest(SCOPES);
  if (!scope) return null;

  const featured = scope.querySelector('.spot-figure.is-active img');
  if (featured?.currentSrc) return featured;

  const box = scope.getBoundingClientRect();
  const image =
    [...scope.querySelectorAll('img')].find((candidate) => {
      if (!candidate.currentSrc) return false;
      const rect = candidate.getBoundingClientRect();
      if (!rect.width) return false;
      const centre = rect.left + rect.width / 2;
      return centre >= box.left - 1 && centre <= box.right + 1;
    }) || scope.querySelector('img');

  return image?.currentSrc ? image : null;
}

function makeGhost(image, rect) {
  const ghost = document.createElement('div');
  ghost.className = 'fly';
  if (image.closest('.spot-figure--cutout')) ghost.classList.add('fly--cutout');
  ghost.style.backgroundImage = `url("${image.currentSrc}")`;
  ghost.style.left = `${rect.left}px`;
  ghost.style.top = `${rect.top}px`;
  ghost.style.width = `${rect.width}px`;
  ghost.style.height = `${rect.height}px`;
  document.body.appendChild(ghost);
  return ghost;
}

export function pulseTrigger(target, className) {
  target.classList.add(className);
  window.setTimeout(() => target.classList.remove(className), 500);
}

export function flyToCart(trigger) {
  if (!trigger || !canFly()) return;
  const target = cartTrigger();
  const image = target ? cardImage(trigger) : null;
  if (!image) return;

  const from = image.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width || !to.width) return;

  const ghost = makeGhost(image, from);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const release = holdCount();
  window.setTimeout(release, 1500);

  const flight = ghost.animate(
    [
      { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.5 - 80}px) scale(0.42) rotate(90deg)`, opacity: 0.95, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.06) rotate(0deg)`, opacity: 0.15 },
    ],
    { duration: 780, easing: 'cubic-bezier(0.55, 0, 0.35, 1)', fill: 'forwards' }
  );

  flight.onfinish = () => {
    ghost.remove();
    pulseTrigger(target, 'is-bumping');
    release();
  };
}

export function flyFromCart(trigger) {
  if (!trigger || !canFly()) return;
  const source = cartTrigger();
  const image = source ? cardImage(trigger) : null;
  if (!image) return;

  const home = image.getBoundingClientRect();
  const from = source.getBoundingClientRect();
  if (!home.width || !from.width) return;

  const ghost = makeGhost(image, home);
  const dx = from.left + from.width / 2 - (home.left + home.width / 2);
  const dy = from.top + from.height / 2 - (home.top + home.height / 2);

  pulseTrigger(source, 'is-dropping');

  const flight = ghost.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(0.06) rotate(0deg)`, opacity: 0 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.12) rotate(22deg)`, opacity: 0.9, offset: 0.12 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.5 - 80}px) scale(0.42) rotate(90deg)`, opacity: 1, offset: 0.5 },
      { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1, offset: 0.86 },
      { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 0 },
    ],
    { duration: 720, easing: 'cubic-bezier(0.4, 0, 0.3, 1)', fill: 'forwards' }
  );

  flight.onfinish = () => ghost.remove();
}

export function rollQty(node, value) {
  if (!node) return;
  const next = String(value);
  if (node.tagName === 'INPUT') {
    node.value = next;
    return;
  }

  const previous = node.textContent.trim();
  if (previous === next || !canFly()) {
    node.textContent = next;
    return;
  }

  const direction = parseInt(next, 10) > parseInt(previous, 10) ? 1 : -1;
  const leaving = node.animate(
    [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: `translateY(${direction * -110}%)`, opacity: 0 },
    ],
    { duration: 150, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }
  );

  leaving.onfinish = () => {
    node.textContent = next;
    leaving.cancel();
    node.animate(
      [
        { transform: `translateY(${direction * 110}%)`, opacity: 0 },
        { transform: 'translateY(0)', opacity: 1 },
      ],
      { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
    );
  };
}

document.addEventListener(
  'click',
  (event) => {
    const button = event.target.closest?.('.card-atc-btn, [data-fly-to-cart]');
    if (button && !button.disabled) flyToCart(button);
  },
  true
);
