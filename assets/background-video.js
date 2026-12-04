const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

class BackgroundVideo extends HTMLElement {
  connectedCallback() {
    this.video = this.querySelector('video');
    if (!this.video) return;
    this.toggle = this.querySelector('[data-video-toggle]');
    this.controller = new AbortController();
    const { signal } = this.controller;

    this.video.muted = true;
    this.paused = reducedMotion.matches;
    this.visible = false;

    this.video.addEventListener('playing', () => this.classList.add('is-ready'), { signal });
    if (this.toggle?.hasAttribute('data-video-progress')) {
      this.lastProgress = 0;
      this.video.addEventListener('timeupdate', () => this.updateProgress(), { signal });
    }
    this.toggle?.addEventListener('click', () => this.setPaused(!this.paused), { signal });
    reducedMotion.addEventListener(
      'change',
      (event) => {
        if (event.matches) this.setPaused(true);
      },
      { signal }
    );

    this.observer = new IntersectionObserver(
      (entries) => {
        this.visible = entries.some((entry) => entry.isIntersecting);
        this.sync();
      },
      { rootMargin: '200px 0px' }
    );
    this.observer.observe(this.video);
    this.render();
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.observer?.disconnect();
    this.video?.pause();
  }

  setPaused(paused) {
    this.paused = paused;
    this.render();
    this.sync();
    this.dispatchEvent(new CustomEvent('background-video:toggle', { bubbles: true, detail: { paused } }));
  }

  sync() {
    if (this.visible && !this.paused) {
      this.video.play()?.catch((error) => {
        if (error.name === 'NotAllowedError') this.setPaused(true);
      });
    } else if (!this.video.paused) {
      this.video.pause();
    }
  }

  updateProgress() {
    const { currentTime, duration } = this.video;
    if (!duration) return;
    const value = currentTime / duration;
    if (value < this.lastProgress) {
      this.toggle.classList.add('is-looping');
      requestAnimationFrame(() => requestAnimationFrame(() => this.toggle.classList.remove('is-looping')));
    }
    this.lastProgress = value;
    this.toggle.style.setProperty('--video-progress', value.toFixed(3));
  }

  render() {
    this.classList.toggle('is-paused', this.paused);
    if (!this.toggle) return;
    const label = this.paused ? this.toggle.dataset.labelPlay : this.toggle.dataset.labelPause;
    if (label) this.toggle.setAttribute('aria-label', label);
  }
}

if (!customElements.get('background-video')) customElements.define('background-video', BackgroundVideo);
