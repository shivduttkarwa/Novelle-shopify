class FacetsRange extends HTMLElement {
  connectedCallback() {
    this.low = this.querySelector('[data-range-low]');
    this.high = this.querySelector('[data-range-high]');
    this.from = this.querySelector('[data-range-from]');
    this.to = this.querySelector('[data-range-to]');
    if (!this.low || !this.high || !this.from || !this.to) return;
    this.controller = new AbortController();
    this.addEventListener('input', (event) => this.onInput(event.target), { signal: this.controller.signal });
    this.paint();
  }

  disconnectedCallback() {
    this.controller?.abort();
  }

  get limit() {
    return Number(this.high.max) || 0;
  }

  onInput(target) {
    if (target === this.low || target === this.high) {
      let low = Number(this.low.value);
      let high = Number(this.high.value);
      if (low > high) {
        if (target === this.low) {
          low = high;
          this.low.value = String(low);
        } else {
          high = low;
          this.high.value = String(high);
        }
      }
      this.from.value = low > 0 ? String(low) : '';
      this.to.value = high < this.limit ? String(high) : '';
    } else if (target === this.from || target === this.to) {
      this.low.value = this.from.value === '' ? '0' : this.from.value;
      this.high.value = this.to.value === '' ? String(this.limit) : this.to.value;
    } else {
      return;
    }
    this.paint();
  }

  paint() {
    const limit = this.limit || 1;
    const low = Number(this.low.value);
    const high = Number(this.high.value);
    this.style.setProperty('--range-from', `${(low / limit) * 100}%`);
    this.style.setProperty('--range-to', `${(high / limit) * 100}%`);
    this.low.classList.toggle('is-top', low >= limit);
  }
}

if (!customElements.get('facets-range')) customElements.define('facets-range', FacetsRange);
