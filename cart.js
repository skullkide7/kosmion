// Carrito de cotización: vive solo en el navegador (localStorage), no
// hay backend de sesión. Guarda únicamente {category, productSlug,
// quantity} — nunca precio ni datos del producto — así siempre se
// resuelve contra el catálogo vivo (Postgres, vía /api/catalog) al mostrarlo o
// al generar la cotización. Si un producto fue eliminado del catálogo,
// se detecta ahí mismo en vez de cotizar algo obsoleto.
const CART_KEY = "kosmion-cart-v1";

function getCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

function addToCart(category, productSlug, quantity = 1) {
  const cart = getCart();
  const existing = cart.find((it) => it.category === category && it.productSlug === productSlug);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({ category, productSlug, quantity });
  }
  saveCart(cart);
}

function removeFromCart(category, productSlug) {
  saveCart(getCart().filter((it) => !(it.category === category && it.productSlug === productSlug)));
}

function setCartQuantity(category, productSlug, quantity) {
  const cart = getCart();
  const item = cart.find((it) => it.category === category && it.productSlug === productSlug);
  if (item) {
    item.quantity = Math.max(1, Math.floor(quantity) || 1);
    saveCart(cart);
  }
}

function clearCart() {
  saveCart([]);
}

function cartCount() {
  return getCart().reduce((sum, it) => sum + it.quantity, 0);
}

function updateCartBadge() {
  const count = cartCount();
  document.querySelectorAll("[data-cart-badge]").forEach((el) => {
    el.textContent = String(count);
    el.style.display = count > 0 ? "flex" : "none";
  });
}

function showToast(message) {
  let toast = document.getElementById("globalToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "globalToast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

updateCartBadge();
