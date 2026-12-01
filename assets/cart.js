const DEBOUNCE_MS = 320;
const quantities = new Map();
const pending = new Map();
let count = 0;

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

async function request(path, options = {}) {
  const response = await fetch(`${root()}${path}`, {
    method: options.body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.status >= 400) {
    const error = new Error(data.description || data.message || response.statusText);
    error.status = data.status || response.status;
    throw error;
  }
  return data;
}

function apply(cart) {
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
  document.dispatchEvent(new CustomEvent('theme:cart-updated', { detail: { cart } }));
}

function fail(error) {
  document.dispatchEvent(new CustomEvent('theme:cart-error', { detail: { message: error.message } }));
  throw error;
}

export function quantityOf(variantId) {
  return quantities.get(String(variantId)) || 0;
}

export function itemCount() {
  return count;
}

export async function getCart() {
  const cart = await request('cart.js');
  apply(cart);
  return cart;
}

export async function addVariant(variantId, quantity = 1) {
  try {
    await request('cart/add.js', { body: { items: [{ id: Number(variantId), quantity }] } });
    return await getCart();
  } catch (error) {
    return fail(error);
  }
}

export function setVariantQuantity(variantId, quantity) {
  const key = String(variantId);
  const entry = pending.get(key) || { waiters: [] };
  window.clearTimeout(entry.timer);
  pending.set(key, entry);

  return new Promise((resolve, reject) => {
    entry.waiters.push({ resolve, reject });
    entry.timer = window.setTimeout(async () => {
      pending.delete(key);
      const { waiters } = entry;
      try {
        const cart = await request('cart/update.js', { body: { updates: { [key]: quantity } } });
        apply(cart);
        waiters.forEach((waiter) => waiter.resolve(cart));
      } catch (error) {
        try {
          await getCart();
        } catch (refreshError) {
          console.error(refreshError);
        }
        waiters.forEach((waiter) => waiter.reject(error));
        document.dispatchEvent(new CustomEvent('theme:cart-error', { detail: { message: error.message } }));
      }
    }, DEBOUNCE_MS);
  });
}
