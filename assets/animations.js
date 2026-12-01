import { loadGsap } from 'motion';

const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const designMode = Boolean(window.Shopify && window.Shopify.designMode);

if (reducedMotion || designMode) {
  root.classList.add('no-motion');
} else {
  try {
    await loadGsap();
    root.classList.add('motion-ready');
    const { runIntro } = await import('intro');
    runIntro();
  } catch (error) {
    root.classList.add('no-motion');
    console.error(error);
  }
}
