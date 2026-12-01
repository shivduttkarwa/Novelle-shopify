const DAY = 86400000;

function parseOffset(value) {
  const match = /^([+-])(\d{2}):?(\d{2})$/.exec(value || '');
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === '-' ? -minutes : minutes;
}

function fill(template, values) {
  return Object.entries(values).reduce((text, [key, value]) => text.split(`[${key}]`).join(String(value)), template || '');
}

function addBusinessDays(start, days) {
  const date = new Date(start.getTime());
  let added = 0;
  while (added < days) {
    date.setTime(date.getTime() + DAY);
    const weekday = date.getUTCDay();
    if (weekday !== 0 && weekday !== 6) added += 1;
  }
  return date;
}

class PdpDelivery extends HTMLElement {
  connectedCallback() {
    this.offset = parseOffset(this.dataset.offset);
    this.formatter = this.createFormatter();
    this.render();
    if (this.querySelector('[data-cutoff]')) this.timer = window.setInterval(() => this.render(), 30000);
  }

  disconnectedCallback() {
    window.clearInterval(this.timer);
  }

  createFormatter() {
    try {
      return new Intl.DateTimeFormat(document.documentElement.lang || undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      });
    } catch (error) {
      return null;
    }
  }

  formatDate(date) {
    if (!this.formatter) return date.toUTCString().slice(0, 11);
    const parts = Object.fromEntries(this.formatter.formatToParts(date).map((part) => [part.type, part.value]));
    return `${parts.weekday}, ${parts.day} ${parts.month}`;
  }

  shopNow() {
    return new Date(Date.now() + this.offset * 60000);
  }

  render() {
    const now = this.shopNow();
    this.renderArrival(now);
    this.renderCutoff(now);
  }

  renderArrival(now) {
    const eta = this.querySelector('[data-eta]');
    if (!eta) return;
    const minDays = Number(this.dataset.minDays) || 0;
    const maxDays = Math.max(minDays, Number(this.dataset.maxDays) || 0);
    const from = addBusinessDays(now, minDays);
    const to = addBusinessDays(now, maxDays);
    const sameDay = from.toISOString().slice(0, 10) === to.toISOString().slice(0, 10);
    eta.textContent = sameDay
      ? fill(this.dataset.labelOne, { from: this.formatDate(from) })
      : fill(this.dataset.labelRange, { from: this.formatDate(from), to: this.formatDate(to) });
  }

  renderCutoff(now) {
    const node = this.querySelector('[data-cutoff]');
    if (!node) return;
    const hour = Math.min(23, Math.max(0, Number(this.dataset.cutoffHour) || 0));
    const secondsNow = now.getUTCHours() * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds();
    let left = hour * 3600 - secondsNow;
    let label = this.dataset.labelToday;
    if (left <= 0) {
      left += 86400;
      label = this.dataset.labelTomorrow;
    }

    const hours = Math.floor(left / 3600);
    const minutes = Math.floor((left % 3600) / 60);
    const clock = hours > 0 ? fill(this.dataset.labelHours, { hours, minutes }) : fill(this.dataset.labelMinutes, { minutes });
    const [before, after = ''] = (label || '').split('[time]');
    const strong = document.createElement('strong');
    strong.textContent = clock;
    node.replaceChildren(document.createTextNode(before), strong, document.createTextNode(after));
  }
}

if (!customElements.get('pdp-delivery')) customElements.define('pdp-delivery', PdpDelivery);
