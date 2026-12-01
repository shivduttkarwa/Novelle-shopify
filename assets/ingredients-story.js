import { loadGsap } from 'motion';

const parseFigure = (raw) => {
  const match = /^(\D*)([\d,]+(?:\.\d+)?)(.*)$/.exec(raw);
  if (!match) return null;
  const digits = match[2];
  const dot = digits.indexOf('.');
  const value = parseFloat(digits.replace(/,/g, ''));
  if (Number.isNaN(value)) return null;
  return {
    prefix: match[1],
    suffix: match[3],
    value,
    decimals: dot === -1 ? 0 : digits.length - dot - 1,
    grouped: digits.indexOf(',') !== -1,
  };
};

const formatFigure = (spec, current) => {
  const parts = current.toFixed(spec.decimals).split('.');
  if (spec.grouped) parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return spec.prefix + parts.join('.') + spec.suffix;
};

class IngredientsStory extends HTMLElement {
  connectedCallback() {
    this.fitSeal();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || (window.Shopify && window.Shopify.designMode)) return;
    this.animate().catch((error) => console.error(error));
  }

  disconnectedCallback() {
    this.context?.revert();
  }

  fitSeal() {
    const text = this.querySelector('.ing-seal-text');
    const path = this.querySelector('.ing-seal-path');
    if (!text || !path || !text.getComputedTextLength) return;

    const fit = () => {
      const glyphs = text.textContent.length;
      if (!glyphs) return;
      text.style.fontSize = '';
      text.style.letterSpacing = '';

      const target = path.getTotalLength();
      const natural = text.getComputedTextLength();
      if (!natural) return;

      const base = parseFloat(window.getComputedStyle(text).fontSize) || 12;
      const scale = Math.min(Math.max(target / natural, 0.7), 1.35);
      text.style.fontSize = `${(base * scale).toFixed(2)}px`;

      const tracking = parseFloat(window.getComputedStyle(text).letterSpacing) || 0;
      const residual = (target - text.getComputedTextLength()) / glyphs;
      text.style.letterSpacing = `${(tracking + residual).toFixed(3)}px`;
    };

    fit();
    document.fonts?.ready.then(fit);
  }

  async animate() {
    const gsap = await loadGsap(['ScrollTrigger']);
    if (!this.isConnected) return;

    this.context = gsap.context(() => {
      const group = this.querySelector('[data-ing-stats]');
      const figures = [];
      this.querySelectorAll('[data-ing-count]').forEach((el) => {
        const spec = parseFigure(el.dataset.ingCount);
        if (spec) figures.push({ el, spec });
      });

      if (group && figures.length) {
        window.ScrollTrigger.create({
          trigger: group,
          start: 'top 85%',
          once: true,
          onEnter: () => {
            figures.forEach((figure, i) => {
              const counter = { n: 0 };
              gsap.to(counter, {
                n: figure.spec.value,
                duration: 1.6,
                delay: i * 0.08,
                ease: 'power2.out',
                onUpdate: () => {
                  figure.el.textContent = formatFigure(figure.spec, counter.n);
                },
                onComplete: () => {
                  figure.el.textContent = formatFigure(figure.spec, figure.spec.value);
                },
              });
            });
          },
        });
      }

      const img = this.querySelector('[data-ing-parallax]');
      if (img) {
        gsap.fromTo(
          img,
          { yPercent: 5.5 },
          {
            yPercent: -5.5,
            ease: 'none',
            scrollTrigger: { trigger: this.querySelector('.ing-story-media'), start: 'top bottom', end: 'bottom top', scrub: true },
          }
        );
      }
    }, this);
  }
}

if (!customElements.get('ingredients-story')) customElements.define('ingredients-story', IngredientsStory);
