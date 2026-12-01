let api = null;

export const ready = import('@shopify/standard-events')
  .then((module) => {
    api = module;
    if (module.createViewEventElement && !customElements.get('s-view-event')) {
      customElements.define('s-view-event', module.createViewEventElement());
    }
    return module;
  })
  .catch(() => null);

const domReady = new Promise((resolve) => {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', resolve, { once: true });
  else resolve();
});

Promise.all([ready, domReady]).then(([module]) => {
  if (!module?.PageViewEvent) return;
  const template = document.querySelector('[data-page-template]')?.dataset.pageTemplate || '';
  document.dispatchEvent(new module.PageViewEvent({ page: { template, title: document.title, url: window.location.href } }));
});

function targetOf(el) {
  return el?.isConnected ? el : document;
}

function whenLoaded(fire) {
  if (api) fire(api);
  else ready.then((module) => module && fire(module));
}

function deferred(name, el, payload) {
  const state = { deferred: null, module: null, settle: null };
  whenLoaded((module) => {
    const EventClass = module[name];
    if (!EventClass) return;
    state.deferred = EventClass.createPromise();
    state.deferred.promise.catch(() => {});
    state.module = module;
    targetOf(el).dispatchEvent(new EventClass({ ...payload, promise: state.deferred.promise }));
    state.settle?.();
  });
  const settle = (fn) => {
    state.settle = () => fn(state.deferred, state.module);
    if (state.deferred) state.settle();
  };
  return {
    resolve: (value) => settle((d, module) => d.resolve(typeof value === 'function' ? value(module) : value)),
    reject: (error) => settle((d) => d.reject(error)),
  };
}

export function toCart(module, ajaxCart) {
  return module.CartLinesUpdateEvent.createCartFromAjaxResponse(ajaxCart);
}

export function cartLinesUpdate(el, action, context, lines) {
  return deferred('CartLinesUpdateEvent', el, { action, context, lines });
}

export function cartNoteUpdate(el, context, note) {
  return deferred('CartNoteUpdateEvent', el, { context, note });
}

export function cartError(el, error, code) {
  whenLoaded((module) => {
    if (module.CartErrorEvent) targetOf(el).dispatchEvent(new module.CartErrorEvent({ error, code }));
  });
}

const SORT_KEYS = {
  manual: 'MANUAL',
  'best-selling': 'BEST_SELLING',
  'title-ascending': 'TITLE',
  'title-descending': 'TITLE',
  'price-ascending': 'PRICE',
  'price-descending': 'PRICE',
  'created-ascending': 'CREATED',
  'created-descending': 'CREATED',
};

function productFilters(params) {
  const filters = [];
  const price = {};
  for (const [name, value] of params) {
    const parts = name.split('.');
    if (parts[0] !== 'filter' || value === '') continue;
    const [, scope, kind, a, b] = parts;
    if (kind === 'availability') filters.push({ available: value === '1' });
    else if (kind === 'price' && (a === 'gte' || a === 'lte')) price[a === 'gte' ? 'min' : 'max'] = Number(value);
    else if (kind === 'product_type') filters.push({ productType: value });
    else if (kind === 'vendor') filters.push({ productVendor: value });
    else if (kind === 'tag') filters.push({ tag: value });
    else if (kind === 'option' && a) filters.push({ variantOption: { name: a, value } });
    else if (kind === 'm' && a && b) filters.push({ [scope === 'p' ? 'productMetafield' : 'variantMetafield']: { namespace: a, key: b, value } });
    else if (kind === 't' && b) filters.push({ taxonomyMetafield: { key: b, value } });
  }
  if (Object.keys(price).length) filters.push({ price });
  return filters;
}

export function collectionUpdate(root, url) {
  const noop = { resolve() {}, reject() {} };
  const source = root.querySelector('s-view-event[view-event-payload]');
  if (!source || !root.querySelector('[data-products-count]')) return noop;
  let collection = null;
  try {
    collection = JSON.parse(source.getAttribute('view-event-payload')).collection;
  } catch (error) {
    return noop;
  }
  if (!collection) return noop;

  const params = new URL(url, window.location.origin).searchParams;
  const signature = (search) =>
    [...search].filter(([name]) => name === 'sort_by' || name.startsWith('filter.')).map((pair) => pair.join('=')).sort().join('&');
  if (signature(params) === signature(new URLSearchParams(window.location.search))) return noop;
  const payload = { collection };
  const filters = productFilters(params);
  if (filters.length) payload.productFilters = filters;
  const sortKey = SORT_KEYS[params.get('sort_by')];
  if (sortKey) payload.sortKey = sortKey;

  const event = deferred('CollectionUpdateEvent', root.querySelector('form') || root, payload);
  return {
    resolve(node) {
      const count = Number(node?.querySelector?.('[data-products-count]')?.dataset.productsCount ?? node?.dataset?.productsCount);
      if (Number.isFinite(count)) event.resolve({ productsCount: count });
      else event.reject(new Error('Missing product count'));
    },
    reject: (error) => event.reject(error),
  };
}
