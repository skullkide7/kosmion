// Carrito de cotización: vive solo en el navegador (localStorage), no
// hay backend de sesión. Guarda únicamente {category, productSlug,
// quantity, variantName} — nunca precio ni datos del producto — así
// siempre se resuelve contra el catálogo vivo (Postgres, vía
// /api/catalog) al mostrarlo o al generar la cotización. Si un
// producto (o su talla) fue eliminado del catálogo, se detecta ahí
// mismo en vez de cotizar algo obsoleto. variantName es opcional: solo
// lo llevan los productos con tallas, y junto con category+productSlug
// identifica la línea (la misma talla repetida suma cantidad; tallas
// distintas del mismo producto quedan en líneas separadas).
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

function sameCartLine(it, category, productSlug, variantName) {
  return it.category === category && it.productSlug === productSlug && (it.variantName || undefined) === (variantName || undefined);
}

function addToCart(category, productSlug, quantity = 1, variantName) {
  const cart = getCart();
  const existing = cart.find((it) => sameCartLine(it, category, productSlug, variantName));
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({ category, productSlug, quantity, variantName: variantName || undefined });
  }
  saveCart(cart);
}

function removeFromCart(category, productSlug, variantName) {
  saveCart(getCart().filter((it) => !sameCartLine(it, category, productSlug, variantName)));
}

function setCartQuantity(category, productSlug, quantity, variantName) {
  const cart = getCart();
  const item = cart.find((it) => sameCartLine(it, category, productSlug, variantName));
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
