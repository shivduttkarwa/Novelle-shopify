class ManifestSection extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const still = reduced || Boolean(window.Shopify && window.Shopify.designMode);

    if (still) {
      this.classList.add('is-animated');
      return;
    }

    this.querySelectorAll('[data-split]').forEach((line, index) => {
      if (line.dataset.splitDone) return;
      const isTitle = Boolean(line.closest('.manifest-title'));
      const baseDelay = isTitle ? 0.5 + index * 0.1 : 0.16 + index * 0.06;
      const speed = isTitle ? 0.022 : 0.014;
      this.split(line, baseDelay, speed);
    });

    const images = [...this.querySelectorAll('.manifest-bg img')];
    if (images.length) {
      let queued = false;
      const onScroll = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          const rect = this.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > window.innerHeight) return;
          const progress = Math.min(Math.max(-rect.top / window.innerHeight, 0), 1);
          images.forEach((image) => {
            image.style.objectPosition = `center ${50 - progress * 4}%`;
          });
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true, signal });
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        this.classList.add('is-animated');
        this.observer.disconnect();
      },
      { threshold: 0.12 }
    );
    this.observer.observe(this);
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.observer?.disconnect();
  }

  split(line, baseDelay, speed) {
    const text = line.textContent;
    const visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    let charCount = 0;
    const words = text.split(' ');

    words.forEach((word, wordIndex) => {
      const wordSpan = document.createElement('span');
      wordSpan.className = 'manifest-word';
      [...word].forEach((letter) => {
        const char = document.createElement('span');
        char.className = 'manifest-char';
        char.textContent = letter;
        char.style.animationDelay = `${baseDelay + charCount * speed}s`;
        wordSpan.appendChild(char);
        charCount += 1;
      });
      visual.appendChild(wordSpan);

      if (wordIndex !== words.length - 1) {
        const space = document.createElement('span');
        space.className = 'manifest-space';
        space.textContent = ' ';
        visual.appendChild(space);
      }
    });

    const spoken = document.createElement('span');
    spoken.className = 'visually-hidden';
    spoken.textContent = text;
    line.replaceChildren(spoken, visual);
    line.dataset.splitDone = 'true';
  }
}

if (!customElements.get('manifest-section')) customElements.define('manifest-section', ManifestSection);
