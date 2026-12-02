export function waveLabel(label, value, dir, previousChars, gsap) {
  gsap.killTweensOf(previousChars);
  gsap.killTweensOf(label);

  label.textContent = '';
  const chars = Array.from(value).map((ch) => {
    const span = document.createElement('span');
    span.style.cssText = 'display:inline-block;will-change:transform,opacity,filter;opacity:0;';
    span.textContent = ch === ' ' ? ' ' : ch;
    label.appendChild(span);
    return span;
  });
  if (!chars.length) return chars;

  gsap.fromTo(
    chars,
    { opacity: 0, y: 20, x: dir === 1 ? -22 : 22, rotationX: -60, filter: 'blur(5px)', transformOrigin: '50% 100%' },
    {
      opacity: 1,
      y: 0,
      x: 0,
      rotationX: 0,
      filter: 'blur(0px)',
      duration: 0.6,
      ease: 'power3.out',
      stagger: { each: 0.05, from: dir === 1 ? 'start' : 'end' },
    }
  );
  return chars;
}

export function fillPanel(parts, slide) {
  if (!slide) return;
  const { heading, text, cta, cta2 } = parts;
  if (heading && slide.heading) heading.textContent = slide.heading;
  if (text && slide.text) text.textContent = slide.text;
  if (cta && slide.button) {
    if (slide.button.text) cta.textContent = slide.button.text;
    if (slide.button.url) cta.setAttribute('href', slide.button.url);
  }
  if (cta2) {
    if (slide.button2?.text) {
      cta2.textContent = slide.button2.text;
      if (slide.button2.url) cta2.setAttribute('href', slide.button2.url);
      cta2.hidden = false;
    } else {
      cta2.hidden = true;
    }
  }
}

export function tallestPanel(panel, width, slides) {
  const probe = panel.cloneNode(true);
  probe.setAttribute('aria-hidden', 'true');
  probe.inert = true;
  probe.style.cssText = `position:absolute;left:0;top:0;width:${width}px;min-height:0;visibility:hidden;pointer-events:none;`;
  panel.parentElement.appendChild(probe);
  const parts = {
    heading: probe.querySelector('[data-hero-heading]'),
    text: probe.querySelector('[data-hero-text]'),
    cta: probe.querySelector('[data-hero-cta]'),
    cta2: probe.querySelector('[data-hero-cta2]'),
  };
  let tallest = 0;
  slides.forEach((slide) => {
    fillPanel(parts, slide);
    tallest = Math.max(tallest, probe.offsetHeight);
  });
  probe.remove();
  return Math.ceil(tallest);
}

export function swapPanel(parts, slide, gsap) {
  const copy = [parts.heading, parts.text].filter(Boolean);
  const ctas = [parts.cta, parts.cta2].filter(Boolean);
  const all = copy.concat(ctas);
  if (!gsap || !all.length) {
    fillPanel(parts, slide);
    return;
  }

  gsap.killTweensOf(all);
  const out = gsap.timeline({
    onComplete: () => {
      fillPanel(parts, slide);
      if (copy.length) gsap.fromTo(copy, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.62, ease: 'power3.out', stagger: 0.07 });
      if (ctas.length) gsap.fromTo(ctas, { autoAlpha: 0, y: 7 }, { autoAlpha: 1, y: 0, duration: 0.32, ease: 'power2.out', stagger: 0.04, delay: 0.05 });
    },
  });
  if (copy.length) out.to(copy, { autoAlpha: 0, y: 14, duration: 0.34, ease: 'power2.in', stagger: 0.04 }, 0);
  if (ctas.length) out.to(ctas, { autoAlpha: 0, y: 6, duration: 0.22, ease: 'power2.in', stagger: 0.03 }, 0);
}
