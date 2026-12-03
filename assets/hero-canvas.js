const SLIDE_DURATION = 3000;
const FADE_DURATION = 2400;
const FADE_FAST = 900;

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);

function coverRect(image, cw, ch) {
  const ir = image.width / image.height;
  const cr = cw / ch;
  if (ir > cr) {
    const dh = ch;
    const dw = dh * ir;
    return { dx: (cw - dw) / 2, dy: 0, dw, dh };
  }
  const dw = cw;
  const dh = dw / ir;
  return { dx: 0, dy: (ch - dh) / 2, dw, dh };
}

export class HeroCanvas {
  constructor({ canvas, hero, slides, mobileQuery, hooks }) {
    this.canvas = canvas;
    this.hero = hero;
    this.slides = slides;
    this.mql = mobileQuery;
    this.hooks = hooks;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.base = document.createElement('canvas');
    this.baseCtx = this.base.getContext('2d', { alpha: false });
    this.imgs = new Array(slides.length).fill(null);
    this.settled = 0;
    this.current = 0;
    this.next = 1;
    this.crossfade = 0;
    this.transitioning = false;
    this.lastSlide = -1;
    this.fadeStart = 0;
    this.count = 0;
    this.dir = 1;
    this.fadeDuration = FADE_DURATION;
    this.pending = -1;
    this.gateOpen = false;
    this.paused = false;
    this.running = false;
    this.raf = 0;
    this.width = 0;
    this.height = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.baseDirty = true;
    this.overlay = null;
    this.pointer = {
      x: 0, y: 0, tx: 0, ty: 0,
      inside: false, moved: false,
      radiusRatio: 0.11, radius: 0, strength: 0,
      lastX: 0, lastY: 0, velocityX: 0, velocityY: 0,
      lastMoveTime: -Infinity,
    };
    this.controller = new AbortController();
    this.render = this.render.bind(this);

    this.load();
    this.bind();
    this.resize();
  }

  pick(slide) {
    return this.mql.matches && slide.mobileSrcset ? { srcset: slide.mobileSrcset, src: slide.mobileSrc } : slide;
  }

  loadImage(index, onDone) {
    const { srcset, src } = this.pick(this.slides[index]);
    const image = new Image();
    image.decoding = 'async';
    image.sizes = '100vw';
    image.srcset = srcset;
    image.src = src;
    image.onload = () => onDone(image);
    image.onerror = () => onDone(null);
  }

  load() {
    this.slides.forEach((slide, index) => {
      this.loadImage(index, (image) => {
        if (this.controller.signal.aborted) return;
        if (image) this.imgs[index] = image;
        this.baseDirty = true;
        this.settled++;
        if (index === 0 && image) this.resize();
        if (this.settled === this.slides.length) this.hooks.onControls?.(this.total());
      });
    });
  }

  bind() {
    const { signal } = this.controller;
    window.addEventListener('resize', () => this.resize(), { signal });
    this.mql.addEventListener(
      'change',
      () => {
        this.slides.forEach((slide, index) => {
          this.loadImage(index, (image) => {
            if (!image || signal.aborted) return;
            this.imgs[index] = image;
            this.baseDirty = true;
            if (index === 0) this.resize();
          });
        });
      },
      { signal }
    );

    const setTarget = (event) => {
      const box = this.canvas.getBoundingClientRect();
      this.pointer.tx = event.clientX - box.left;
      this.pointer.ty = event.clientY - box.top;
    };
    this.hero.addEventListener(
      'pointermove',
      (event) => {
        setTarget(event);
        this.pointer.moved = true;
        this.pointer.lastMoveTime = performance.now();
      },
      { signal }
    );
    this.hero.addEventListener(
      'pointerenter',
      (event) => {
        this.pointer.inside = true;
        setTarget(event);
      },
      { signal }
    );
    this.hero.addEventListener(
      'pointerleave',
      () => {
        this.pointer.inside = false;
      },
      { signal }
    );

    this.observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) this.start();
      else this.stop();
    });
    this.observer.observe(this.hero);
  }

  start() {
    if (this.running) return;
    this.running = true;
    if (this.lastSlide >= 0) this.lastSlide = performance.now();
    this.raf = requestAnimationFrame(this.render);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  destroy() {
    this.stop();
    this.controller.abort();
    this.observer?.disconnect();
  }

  openGate() {
    this.gateOpen = true;
    this.lastSlide = -1;
  }

  total() {
    return this.imgs.filter(Boolean).length;
  }

  displayIndex() {
    return this.transitioning ? this.next : this.current;
  }

  resize() {
    const box = this.canvas.getBoundingClientRect();
    this.width = box.width;
    this.height = box.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.base.width = this.canvas.width;
    this.base.height = this.canvas.height;
    this.baseCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.overlay = null;
    this.baseDirty = true;
    this.pointer.radius = Math.min(this.width, this.height) * this.pointer.radiusRatio;
  }

  begin(targetIndex, dir, timestamp, fast) {
    const total = this.total();
    if (this.transitioning || total < 2) return;
    const target = ((targetIndex % total) + total) % total;
    if (target === this.current) return;
    this.fadeDuration = fast ? FADE_FAST : FADE_DURATION;
    this.transitioning = true;
    this.fadeStart = timestamp;
    this.dir = dir;
    this.count++;
    this.next = target;
    this.hooks.onBegin?.(target, dir, SLIDE_DURATION + this.fadeDuration);
  }

  goTo(targetIndex, dir) {
    const total = this.total();
    if (total < 2) return;
    const target = ((targetIndex % total) + total) % total;
    const now = performance.now();
    if (this.transitioning) {
      this.pending = target;
      if (this.fadeDuration > FADE_FAST) {
        const progress = Math.min(1, (now - this.fadeStart) / this.fadeDuration);
        this.fadeDuration = FADE_FAST;
        this.fadeStart = now - progress * FADE_FAST;
      }
      return;
    }
    this.begin(target, dir, now, true);
    this.lastSlide = now;
  }

  cycleDuration() {
    return SLIDE_DURATION + this.fadeDuration;
  }

  drawBase(tCtx) {
    const { width, height } = this;
    const curr = this.imgs[this.current];
    if (!curr) return;
    const c = coverRect(curr, width, height);

    tCtx.save();
    tCtx.clearRect(0, 0, width, height);
    tCtx.drawImage(curr, c.dx, c.dy, c.dw, c.dh);

    if (this.transitioning) {
      const next = this.imgs[this.next];
      const t = performance.now() * 0.001;
      const amp = height * 0.092 * Math.sin(Math.PI * this.crossfade);
      const sweepX = this.dir === 1
        ? this.crossfade * (width + amp * 2) - amp
        : (1 - this.crossfade) * (width + amp * 2) - amp;
      const waveX = (y) => sweepX + amp * (0.65 * Math.sin(y * 0.010 + t * 1.9) + 0.35 * Math.sin(y * 0.025 - t * 2.3));

      this.hooks.onWave?.(waveX, this.dir);

      if (next && next.naturalWidth) {
        const n = coverRect(next, width, height);
        tCtx.save();
        tCtx.beginPath();
        const edge = this.dir === 1 ? -2 : width + 2;
        tCtx.moveTo(edge, -2);
        tCtx.lineTo(waveX(0), -2);
        for (let y = 0; y <= height + 2; y += 2) tCtx.lineTo(waveX(y), y);
        tCtx.lineTo(edge, height + 2);
        tCtx.closePath();
        tCtx.clip();
        tCtx.drawImage(next, n.dx, n.dy, n.dw, n.dh);
        tCtx.restore();

        const glowW = Math.max(12, height * 0.04 * Math.sin(Math.PI * this.crossfade));
        const glow = tCtx.createLinearGradient(-glowW, 0, glowW, 0);
        glow.addColorStop(0, 'rgba(255,255,255,0)');
        glow.addColorStop(0.5, 'rgba(255,255,255,0.07)');
        glow.addColorStop(1, 'rgba(255,255,255,0)');
        tCtx.save();
        tCtx.fillStyle = glow;
        for (let y = 0; y < height; y += 2) {
          tCtx.setTransform(this.dpr, 0, 0, this.dpr, waveX(y) * this.dpr, y * this.dpr);
          tCtx.fillRect(-glowW, 0, glowW * 2, 2);
        }
        tCtx.restore();
      }
    }

    if (!this.overlay) {
      this.overlay = tCtx.createLinearGradient(0, 0, width, height);
      this.overlay.addColorStop(0, 'rgba(11, 42, 31, 0.42)');
      this.overlay.addColorStop(0.45, 'rgba(0,  0,  0,  0.02)');
      this.overlay.addColorStop(1, 'rgba(0,  0,  0,  0.34)');
    }
    tCtx.fillStyle = this.overlay;
    tCtx.fillRect(0, 0, width, height);
    tCtx.restore();
  }

  drawPointer() {
    const { pointer, ctx, base, width, height } = this;
    if (!pointer.moved) return;

    pointer.x += (pointer.tx - pointer.x) * 0.16;
    pointer.y += (pointer.ty - pointer.y) * 0.16;
    pointer.velocityX = pointer.x - pointer.lastX;
    pointer.velocityY = pointer.y - pointer.lastY;
    pointer.lastX = pointer.x;
    pointer.lastY = pointer.y;

    const now = performance.now();
    const moving = pointer.inside && now - pointer.lastMoveTime < 72;
    pointer.strength += ((moving ? 1 : 0) - pointer.strength) * 0.14;
    if (pointer.strength < 0.01) return;

    const time = now * 0.0012;
    const ssx = base.width / width;
    const ssy = base.height / height;
    const flow = Math.min(1, Math.hypot(pointer.velocityX, pointer.velocityY) / 36);
    const rx = pointer.radius * (1 + 0.04 * pointer.strength);
    const ry = pointer.radius * (0.9 + 0.02 * Math.sin(time * 1.1));
    const swirlS = rx * (0.028 + 0.01 * pointer.strength);
    const pressureS = rx * (0.017 + 0.01 * flow);
    const trailS = 0.28 + flow * 0.34;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';

    for (let y = pointer.y - ry; y <= pointer.y + ry; y += 1) {
      const dy = y - pointer.y;
      const ny = dy / ry;
      if (Math.abs(ny) >= 1) continue;
      const core = Math.max(0, 1 - ny * ny);
      const halfW = rx * Math.sqrt(core);
      if (halfW < 1.2) continue;

      const stripX = pointer.x - halfW;
      const stripW = halfW * 2;
      const falloff = Math.pow(core, 2.5);
      const swirl = Math.sin(dy * 0.018 - time * 2.4 + pointer.x * 0.0018) * swirlS * falloff;
      const pressure = Math.cos(dy * 0.031 + time * 1.55) * pressureS * falloff;
      const ripple = Math.sin(dy * 0.011 - time * 1.15) * (pressureS * 0.35) * falloff;
      const trailX = pointer.velocityX * trailS * falloff;
      const trailY = pointer.velocityY * (trailS * 0.1) * falloff;
      const shear = ny * pointer.velocityX * 0.06 * falloff;
      const offsetX = swirl + pressure + ripple + trailX + shear;
      const offsetY = Math.sin(dy * 0.02 - time * 2.1) * (ry * 0.012) * falloff + trailY;

      const srcX = (stripX - offsetX) * ssx;
      const srcY = (y - offsetY) * ssy;
      const srcW = stripW * ssx;
      const srcH = ssy;
      if (srcX < 0 || srcY < 0 || srcX + srcW > base.width || srcY + srcH > base.height) continue;

      ctx.globalAlpha = 0.92 + falloff * 0.08;
      ctx.drawImage(base, srcX, srcY, srcW, srcH, stripX, y, stripW, 1.2);
    }

    ctx.restore();
  }

  drawNoise() {
    const { ctx, width, height } = this;
    ctx.save();
    ctx.globalAlpha = 0.03;
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 90; i++) {
      ctx.fillRect(Math.random() * width, Math.random() * height, Math.random() * 1.1, Math.random() * 1.1);
    }
    ctx.restore();
  }

  render(timestamp) {
    if (!this.running) return;
    if (this.gateOpen && this.lastSlide < 0) this.lastSlide = timestamp;

    const first = this.imgs[0];
    if (first && first.naturalWidth) {
      if (this.total() > 1) {
        if (!this.transitioning && !this.paused && this.lastSlide >= 0 && timestamp - this.lastSlide > SLIDE_DURATION) {
          this.begin(this.current + 1, this.count % 2 === 0 ? 1 : -1, timestamp);
        }
        if (this.transitioning) {
          const raw = Math.min(1, (timestamp - this.fadeStart) / this.fadeDuration);
          this.crossfade = easeInOut(raw);
          if (raw >= 1) {
            this.current = this.next;
            this.transitioning = false;
            this.crossfade = 0;
            this.lastSlide = timestamp;
            this.baseDirty = true;
            this.hooks.onSettle?.(this.current);
            if (this.pending >= 0) {
              const queued = this.pending;
              this.pending = -1;
              if (queued !== this.current) this.begin(queued, queued > this.current ? 1 : -1, timestamp, true);
            }
          }
        }
      }

      if (this.transitioning || this.baseDirty) {
        this.baseDirty = false;
        this.drawBase(this.baseCtx);
      }
      this.ctx.clearRect(0, 0, this.width, this.height);
      this.ctx.drawImage(this.base, 0, 0, this.base.width, this.base.height, 0, 0, this.width, this.height);
      this.drawPointer();
      this.drawNoise();
      if (!this.drawn) {
        this.drawn = true;
        this.canvas.classList.add('is-drawn');
      }
    }

    this.raf = requestAnimationFrame(this.render);
  }
}
