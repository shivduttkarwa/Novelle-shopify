import { cartError, cartLinesUpdate, cartNoteUpdate, toCart } from 'storefront-events';

const DEBOUNCE_MS = 320;
const quantities = new Map();
const pending = new Map();
let count = 0;
let active = 0;
let chain = Promise.resolve();

function readInitialState() {
  const node = document.getElementById('CartState');
  if (!node) return;
  try {
    const state = JSON.parse(node.textContent);
    count = Number(state.count) || 0;
    (state.items || []).forEach(([variantId, quantity]) => {
      quantities.set(String(variantId), (quantities.get(String(variantId)) || 0) + quantity);
    });
  } catch (error) {
    console.error(error);
  }
}

readInitialState();

function root() {
  return (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';
}

function sectionIds() {
  const ids = [...document.querySelectorAll('[data-cart-section]')].map((el) => el.dataset.cartSection).filter(Boolean);
  return [...new Set(ids)].slice(0, 5);
}

function strings() {
  try {
    return JSON.parse(document.querySelector('[data-cart-strings]')?.textContent || '{}');
  } catch (error) {
    return {};
  }
}

function serial(task) {
  active += 1;
  const run = () => {
    active -= 1;
    return task();
  };
  chain = chain.then(run, run);
  return chain;
}

async function request(path, body, withSections = true) {
  const ids = body && withSections ? sectionIds() : [];
  if (ids.length) {
    body.sections = ids.join(',');
    body.sections_url = window.location.pathname;
  }
  const response = await fetch(`${root()}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.description || strings().error || response.statusText);
    error.status = response.status;
    throw error;
  }
  return data;
}

function apply(cart, sections) {
  quantities.clear();
  (cart.items || []).forEach((item) => {
    const key = String(item.variant_id);
    quantities.set(key, (quantities.get(key) || 0) + item.quantity);
  });
  count = cart.item_count || 0;

  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = String(count);
    el.classList.toggle('cart-count--visible', count > 0);
  });
  document.dispatchEvent(new CustomEvent('theme:cart-updated', { detail: { cart, sections: sections || null } }));
}

function result(cart, userErrors = []) {
  return (module) => ({ cart: toCart(module, cart), userErrors, warnings: [] });
}

function declined(error) {
  return [{ code: error.status === 422 ? 'MAXIMUM_EXCEEDED' : 'INVALID', field: ['lines'], message: error.message }];
}

async function settleFailure(error, event, source) {
  if (!error.status) error.message = strings().error || error.message;
  let cart = null;
  try {
    cart = await refreshCart();
  } catch (refreshError) {
    console.error(refreshError);
  }
  if (cart && error.status && error.status < 500) {
    event.resolve(result(cart, declined(error)));
  } else {
    event.reject(error);
    cartError(source, error.message, 'SERVICE_UNAVAILABLE');
  }
  document.dispatchEvent(new CustomEvent('theme:cart-error', { detail: { message: error.message } }));
}

export function openCart() {
  const event = new CustomEvent('theme:cart-open', { cancelable: true });
  document.dispatchEvent(event);
  if (!event.defaultPrevented) window.location.assign(`${root()}cart`);
}

export function quantityOf(variantId) {
  return quantities.get(String(variantId)) || 0;
}

export function itemCount() {
  return count;
}

export function isBusy() {
  return pending.size > 0 || active > 0;
}

export async function refreshCart() {
  const ids = sectionIds();
  const [cart, sections] = await Promise.all([
    request('cart.js'),
    ids.length
      ? fetch(`${window.location.pathname}?sections=${ids.join(',')}`)
          .then((response) => response.json())
          .catch(() => null)
      : null,
  ]);
  apply(cart, sections);
  return cart;
}

export function getCart() {
  return refreshCart();
}

export function addVariant(variantId, quantity = 1, options = {}) {
  const { source, context = 'product', properties, sellingPlan } = options;
  const item = { id: Number(variantId), quantity };
  if (properties) item.properties = properties;
  if (sellingPlan) item.selling_plan = sellingPlan;

  return serial(async () => {
    const event = cartLinesUpdate(source, 'add', context, [{ merchandiseId: String(variantId), quantity }]);
    try {
      const added = await request('cart/add.js', { items: [item] });
      const cart = await request('cart.js');
      apply(cart, added.sections);
      event.resolve(result(cart));
      return cart;
    } catch (error) {
      await settleFailure(error, event, source);
      throw error;
    }
  });
}

function queueChange(id, quantity, options) {
  const entry = pending.get(id) || { waiters: [] };
  window.clearTimeout(entry.timer);
  entry.quantity = quantity;
  entry.options = options;
  pending.set(id, entry);

  return new Promise((resolve, reject) => {
    entry.waiters.push({ resolve, reject });
    entry.timer = window.setTimeout(() => {
      pending.delete(id);
      serial(() => runChange(id, entry)).catch(() => {});
    }, options.immediate ? 0 : DEBOUNCE_MS);
  });
}

async function runChange(id, { quantity, options, waiters }) {
  const { source, context } = options;
  const event = cartLinesUpdate(source, quantity === 0 ? 'remove' : 'update', context, [{ id, quantity }]);
  try {
    const cart = await request('cart/change.js', { id, quantity });
    const line = (cart.items || []).find((item) => item.key === id || String(item.variant_id) === id);
    apply(cart, cart.sections);
    if (quantity > 0 && line && line.quantity < quantity) {
      const template = strings().capped || '';
      const error = new Error(template.replace('[quantity]', line.quantity).replace('[title]', line.product_title));
      error.status = 422;
      event.resolve(result(cart, declined(error)));
      waiters.forEach((waiter) => waiter.reject(error));
      return;
    }
    event.resolve(result(cart));
    waiters.forEach((waiter) => waiter.resolve(cart));
  } catch (error) {
    await settleFailure(error, event, source);
    waiters.forEach((waiter) => waiter.reject(error));
  }
}

export function setVariantQuantity(variantId, quantity, options = {}) {
  return queueChange(String(variantId), quantity, { context: 'product', ...options });
}

export function setLineQuantity(key, quantity, options = {}) {
  return queueChange(String(key), quantity, { context: 'cart', ...options });
}

export function updateNote(note, options = {}) {
  const { source } = options;
  return serial(async () => {
    const event = cartNoteUpdate(source, 'cart', note);
    try {
      const cart = await request('cart/update.js', { note }, false);
      event.resolve(result(cart));
      return cart;
    } catch (error) {
      event.reject(error);
      cartError(source, error.message, 'SERVICE_UNAVAILABLE');
      throw error;
    }
  });
}
