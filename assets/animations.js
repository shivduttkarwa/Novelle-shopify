import { loadGsap, markIntroDone } from 'motion';

const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const designMode = Boolean(window.Shopify && window.Shopify.designMode);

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
