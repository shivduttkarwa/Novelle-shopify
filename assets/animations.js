import { loadGsap, markIntroDone } from 'motion';

const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const designMode = Boolean(window.Shopify && window.Shopify.designMode);

const offscreen = new IntersectionObserver(
  (entries) => entries.forEach((entry) => entry.target.classList.toggle('is-offscreen', !entry.isIntersecting)),
  { rootMargin: '25% 0px' }
);
const watchedSections = 'main .shopify-section, .shopify-section-group-footer-group';
const watchSection = (element) => {
  if (element instanceof Element && element.matches(watchedSections)) offscreen.observe(element);
};
document.querySelectorAll(watchedSections).forEach(watchSection);
document.addEventListener('shopify:section:load', (event) => watchSection(event.target));
document.addEventListener('shopify:section:unload', (event) => {
  if (event.target instanceof Element) offscreen.unobserve(event.target);
});

if (reducedMotion || designMode) {
  root.classList.add('no-motion');
  markIntroDone();
} else {
  try {
    await loadGsap(['ScrollTrigger', 'SplitText']);
    root.classList.add('motion-ready');
    const [{ initReveal }, { runIntro }] = await Promise.all([import('reveal'), import('intro')]);
    initReveal();
    runIntro();
  } catch (error) {
    root.classList.add('no-motion');
    markIntroDone();
    console.error(error);
  }
}
