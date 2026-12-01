export function initLoadMore(page) {
  const wrap = page.querySelector('[data-loadmore]');
  if (!wrap) return;
  wrap.hidden = false;
  wrap.classList.add('is-auto');
  const pagination = page.querySelector('[data-pagination]');
  if (pagination) pagination.hidden = true;
  queueAutoLoad(page);
}

export function queueAutoLoad(page) {
  if (page.autoQueued) return;
  page.autoQueued = true;
  requestAnimationFrame(() => {
    page.autoQueued = false;
    const wrap = page.querySelector('[data-loadmore]');
    const button = wrap?.querySelector('[data-loadmore-btn]');
    if (!wrap || wrap.hidden || !button || button.disabled) return;
    if (wrap.getBoundingClientRect().top < window.innerHeight + 600) loadMore(page);
  });
}

export async function loadMore(page) {
  const button = page.querySelector('[data-loadmore-btn]');
  const grid = page.querySelector('.shop-grid');
  if (!button || !grid || button.disabled) return;
  button.disabled = true;
  button.classList.add('is-loading');
  try {
    const doc = await page.fetchSection(button.dataset.next, page.controller.signal);
    const added = [...doc.querySelectorAll('.shop-grid > li')].map((card) => grid.appendChild(document.importNode(card, true)));
    page.reveal(added);
    const nextWrap = doc.querySelector('[data-loadmore]');
    const nextButton = nextWrap?.querySelector('[data-loadmore-btn]');
    const count = page.querySelector('[data-loadmore-count]');
    const fill = page.querySelector('[data-loadmore-fill]');
    const nextCount = nextWrap?.querySelector('[data-loadmore-count]');
    const nextFill = nextWrap?.querySelector('[data-loadmore-fill]');
    if (count && nextCount) count.textContent = nextCount.textContent;
    if (fill && nextFill) fill.style.width = nextFill.style.width;
    if (nextButton) {
      button.dataset.next = nextButton.dataset.next;
      button.disabled = false;
      button.classList.remove('is-loading');
      queueAutoLoad(page);
    } else {
      button.remove();
      if (fill) fill.style.width = '100%';
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
    button.disabled = false;
    button.classList.remove('is-loading');
  }
}
