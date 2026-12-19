// Página /carrito: lista los productos agregados con "Añadir a mi
// cotización", resueltos SIEMPRE contra el catálogo vivo (PRODUCTS) —
// si un producto fue eliminado del sitio, se marca como no disponible
// en vez de cotizarlo a ciegas. Desde acá "Recibir cotización" envía
// TODOS los productos válidos en un solo PDF vía /api/cotizar.

function resolveCartEntries() {
  return getCart().map((entry) => {
    const product = findProduct(entry.category, entry.productSlug);
    // Si la línea pedía una talla, esta debe seguir existiendo en el
    // producto; si no (se borró o renombró), se trata como no
    // disponible en vez de cotizar el precio base por error.
    const variant = product && entry.variantName ? product.variants.find((v) => v.name === entry.variantName) : null;
    const variantMissing = Boolean(entry.variantName) && !variant;
    return { ...entry, product, variant, variantMissing };
  });
}

function renderCartItem(entry) {
  const { category, productSlug, variantName, quantity, product, variant, variantMissing } = entry;

  if (!product || product.isActive === false || variantMissing) {
    return `
      <div class="cart-item unavailable">
        <div class="photo" style="background:var(--border)"><svg class="icon"><use href="#i-shield"/></svg></div>
        <div>
          <h4>${
            !product
              ? "Este producto ya no está disponible"
              : variantMissing
              ? `La talla "${variantName}" ya no está disponible`
              : "Este producto no está disponible para cotización"
          }</h4>
          <div class="meta">${
            !product
              ? "Puede haber sido eliminado o renombrado en el catálogo."
              : variantMissing
              ? "Puede haber sido eliminada o renombrada en el catálogo."
              : "Está marcado como offline en el catálogo."
          }</div>
        </div>
        <div></div>
        <div></div>
        <button type="button" class="remove-btn" data-remove data-category="${category}" data-slug="${productSlug}" data-variant="${variantName || ""}" aria-label="Quitar">
          <svg class="icon"><use href="#i-trash"/></svg>
        </button>
      </div>
    `;
  }

  const meta = CONCEPT_META[category];
  const unitPrice = variant ? variant.price : product.price;
  const lineTotal = unitPrice * quantity;
  const photo = product.imageUrl
    ? `<img src="${product.imageUrl}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`
    : `<svg class="icon"><use href="#${meta.icon}"/></svg>`;

  return `
    <div class="cart-item">
      <div class="photo concept-${category}">${photo}</div>
      <div>
        <h4>${product.title}</h4>
        <div class="meta">${meta.label}${variant ? ` · Talla: ${variant.name}` : ""} · Entrega: ${product.deliveryTime}</div>
      </div>
      <div class="qty-stepper" data-qty-stepper data-category="${category}" data-slug="${productSlug}" data-variant="${variantName || ""}">
        <button type="button" data-qty-minus aria-label="Restar"><svg class="icon"><use href="#i-minus"/></svg></button>
        <span data-qty-value>${quantity}</span>
        <button type="button" data-qty-plus aria-label="Sumar"><svg class="icon"><use href="#i-plus"/></svg></button>
      </div>
      <div class="price">${unitPrice > 0 ? CLP.format(lineTotal) : "Pendiente de cotización"}${unitPrice > 0 ? '<span class="iva-note" style="display:block;">+ IVA</span>' : ""}</div>
      <button type="button" class="remove-btn" data-remove data-category="${category}" data-slug="${productSlug}" data-variant="${variantName || ""}" aria-label="Quitar">
        <svg class="icon"><use href="#i-trash"/></svg>
      </button>
    </div>
  `;
}

function renderCartPage() {
  const root = document.getElementById("cartPage");
  if (!root) return;

  const entries = resolveCartEntries();

  if (entries.length === 0) {
    root.innerHTML = `
      <div class="wrap">
        <div class="cart-empty">
          <h2>Tu cotización está vacía</h2>
          <p>Agrega productos desde el <a href="/#servicios">catálogo</a> con "Añadir a mi cotización".</p>
        </div>
      </div>`;
    return;
  }

  const validEntries = entries.filter((e) => e.product && e.product.isActive !== false && !e.variantMissing);
  const subtotal = validEntries.reduce((sum, e) => sum + (e.variant ? e.variant.price : e.product.price) * e.quantity, 0);
  const iva = Math.round(subtotal * 0.19);
  const total = subtotal + iva;

  root.innerHTML = `
    <div class="wrap">
      <div class="breadcrumb"><a href="/">Inicio</a> / Mi cotización</div>
      <div class="category-title-row"><h1>Mi cotización</h1></div>

      <div class="cart-grid">
        <div class="cart-list">
          ${entries.map(renderCartItem).join("")}
        </div>

        <div class="cart-summary">
          <h3>Resumen</h3>
          <div class="cart-summary-row"><span>Neto</span><span>${CLP.format(subtotal)}</span></div>
          <div class="cart-summary-row"><span>IVA (19%)</span><span>${CLP.format(iva)}</span></div>
          <div class="cart-summary-row total"><span>Total</span><span>${CLP.format(total)}</span></div>

          <form id="cartQuoteForm">
            <input type="text" id="ccCompany" placeholder="Nombre de la empresa" autocomplete="organization" required />
            <input type="text" id="ccContact" placeholder="Nombre de contacto" autocomplete="name" required />
            <input type="email" id="ccEmail" placeholder="Correo corporativo" autocomplete="email" required />
            <input type="tel" id="ccPhone" placeholder="Teléfono" autocomplete="tel" required />
            <input type="text" id="ccRut" placeholder="Rut de la empresa" />
            <button type="submit" class="btn btn-primary btn-block">Recibir cotización por mi listado</button>
            <p class="quote-form-msg" id="ccMsg"></p>
          </form>
        </div>
      </div>
    </div>
  `;

  wireCartEvents(entries);
}

function wireCartEvents(entries) {
  document.querySelectorAll("[data-remove]").forEach((btn) => {
    btn.addEventListener("click", () => {
      removeFromCart(btn.dataset.category, btn.dataset.slug, btn.dataset.variant || undefined);
      renderCartPage();
    });
  });

  document.querySelectorAll("[data-qty-stepper]").forEach((stepper) => {
    const { category, slug, variant } = stepper.dataset;
    const valueEl = stepper.querySelector("[data-qty-value]");
    stepper.querySelector("[data-qty-minus]").addEventListener("click", () => {
      const next = Math.max(1, parseInt(valueEl.textContent, 10) - 1);
      setCartQuantity(category, slug, next, variant || undefined);
      renderCartPage();
    });
    stepper.querySelector("[data-qty-plus]").addEventListener("click", () => {
      const next = parseInt(valueEl.textContent, 10) + 1;
      setCartQuantity(category, slug, next, variant || undefined);
      renderCartPage();
    });
  });

  const form = document.getElementById("cartQuoteForm");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.getElementById("ccMsg");
    const email = document.getElementById("ccEmail").value.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      msg.textContent = "Ingresa un email válido.";
      msg.className = "quote-form-msg error";
      return;
    }

    const validItems = entries
      .filter((e) => e.product && e.product.isActive !== false && !e.variantMissing)
      .map((e) => ({ category: e.category, productSlug: e.productSlug, quantity: e.quantity, variantName: e.variantName }));

    if (validItems.length === 0) {
      msg.textContent = "No hay productos disponibles para cotizar.";
      msg.className = "quote-form-msg error";
      return;
    }

    const submitBtn = form.querySelector("button[type=submit]");
    submitBtn.disabled = true;
    submitBtn.textContent = "Enviando...";
    msg.textContent = "";
    msg.className = "quote-form-msg";

    try {
      const resp = await fetch("/api/cotizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: validItems,
          client: {
            name: document.getElementById("ccCompany").value.trim(),
            contactName: document.getElementById("ccContact").value.trim(),
            email,
            phone: document.getElementById("ccPhone").value.trim(),
            rut: document.getElementById("ccRut").value.trim(),
          },
        }),
      });
      const data = await resp.json();
      if (data.ok) {
        clearCart();
        msg.textContent = `Listo — te enviamos la cotización N° ${data.number} a ${email}.`;
        msg.className = "quote-form-msg success";
        submitBtn.hidden = true;
      } else {
        msg.textContent = data.error || "No pudimos enviar la cotización.";
        msg.className = "quote-form-msg error";
      }
    } catch {
      msg.textContent = "Error de conexión. Intenta nuevamente.";
      msg.className = "quote-form-msg error";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Recibir cotización por mi listado";
    }
  });
}

onCatalogReady(renderCartPage);
