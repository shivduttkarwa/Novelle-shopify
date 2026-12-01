import { loadGsap } from 'motion';

class ServicesMethod extends HTMLElement {
  connectedCallback() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || (window.Shopify && window.Shopify.designMode)) return;
    this.controller = new AbortController();
    this.animate().catch((error) => console.error(error));
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.context?.revert();
  }

  async animate() {
    const gsap = await loadGsap(['ScrollTrigger']);
    if (!this.isConnected) return;

    const wrap = this.querySelector('[data-svc-steps]');
    const steps = [...this.querySelectorAll('[data-svc-step]')];
    const names = [...this.querySelectorAll('[data-svc-step-name]')];
    const imgs = [...this.querySelectorAll('[data-svc-img]')];
    const descs = [...this.querySelectorAll('[data-svc-desc]')];
    const imgsOuter = this.querySelector('[data-svc-imgs-outer]');
    const imgsWrap = this.querySelector('[data-svc-imgs]');
    if (!wrap || !steps.length || !imgsWrap || !imgsOuter) return;

    const canHover = window.matchMedia('(hover: hover)').matches;
    const { ScrollTrigger } = window;
    let current = -1;

    this.context = gsap.context(() => {
      gsap.set(names, { autoAlpha: 0 });
      gsap.set(imgsWrap, { scale: 0, rotate: 45 });
      gsap.set(imgs, { autoAlpha: 0, scale: 0, rotate: 45, yPercent: -50 });
      gsap.set(descs, { autoAlpha: 0, scale: 0.75, xPercent: 25 });

      const showStep = (index) => {
        gsap.to(names, { autoAlpha: 0, duration: 0.5, ease: 'expo.out', overwrite: true });
        gsap.to(names[index], { autoAlpha: 1, duration: 0.5, ease: 'expo.out', overwrite: true });

        imgs.forEach((img, i) => {
          if (i === index) return;
          gsap.to(img, { autoAlpha: 0, scale: 0, yPercent: -50, rotate: -45, duration: 0.66, ease: 'expo.out', overwrite: true });
        });
        gsap.fromTo(
          imgs[index],
          { autoAlpha: 0, scale: 0, rotate: 45, yPercent: 50 },
          { autoAlpha: 1, scale: 1, rotate: 0, yPercent: 0, duration: 0.66, ease: 'expo.out', overwrite: true }
        );

        descs.forEach((desc, i) => {
          if (i === index) return;
          gsap.to(desc, { autoAlpha: 0, scale: 0.75, xPercent: 25, duration: 0.66, ease: 'expo.out', overwrite: true });
        });
        gsap.fromTo(
          descs[index],
          { autoAlpha: 0, scale: 0.75, xPercent: -25 },
          { autoAlpha: 1, scale: 1, xPercent: 0, duration: 0.66, ease: 'expo.out', overwrite: true }
        );
      };

      const activeIndex = () => {
        const line = (parseFloat(window.getComputedStyle(imgsOuter).top) || 0) + imgsOuter.offsetHeight / 2;
        let next = 0;
        steps.forEach((step, i) => {
          if (step.getBoundingClientRect().top <= line) next = i;
        });
        return next;
      };

      const sync = () => {
        const next = activeIndex();
        if (next === current) return;
        current = next;
        showStep(next);
      };

      ScrollTrigger.create({
        trigger: imgsWrap,
        start: 'bottom 80%',
        onEnter: () => {
          gsap.to(imgsWrap, { rotate: 0, scale: 1, duration: 1, ease: 'expo.out' });
          gsap.to(imgs[0], { autoAlpha: 1, rotate: 0, scale: 1, yPercent: 0, duration: 1, ease: 'expo.out', delay: 0.22 });
          gsap.to(names[0], { autoAlpha: 1, duration: 1, ease: 'expo.out', delay: 0.22 });
          gsap.fromTo(
            descs[0],
            { autoAlpha: 0, scale: 0.75, xPercent: -25 },
            { autoAlpha: 1, scale: 1, xPercent: 0, duration: 1, ease: 'expo.out', delay: 0.44 }
          );
          current = 0;
          sync();
        },
        onLeaveBack: () => {
          gsap.to(imgsWrap, { rotate: 45, scale: 0, duration: 1, ease: 'expo.out', delay: 0.22 });
          gsap.to(imgs[0], { autoAlpha: 0, rotate: 45, scale: 0, duration: 1, ease: 'expo.out' });
          gsap.to(names[0], { autoAlpha: 0, duration: 1, ease: 'expo.out' });
          gsap.to(descs[0], { autoAlpha: 0, scale: 0.75, xPercent: 25, duration: 0.66, ease: 'expo.out' });
          current = -1;
        },
      });

      ScrollTrigger.create({ trigger: wrap, start: 'top bottom', end: 'bottom top', onUpdate: sync });

      if (canHover) {
        const quickX = gsap.quickTo(imgsOuter, 'x', { duration: 0.6, ease: 'power3.out' });
        const quickRotate = gsap.quickTo(imgsOuter, 'rotation', { duration: 0.6, ease: 'power3.out' });
        window.addEventListener(
          'mousemove',
          (event) => {
            const relativeX = (event.clientX / window.innerWidth) * 2 - 1;
            quickX(relativeX * 40);
            quickRotate(relativeX * 4);
          },
          { signal: this.controller.signal }
        );
      }
    }, this);
  }
}

if (!customElements.get('services-method')) customElements.define('services-method', ServicesMethod);
