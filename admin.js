// Panel de administración: una sola página que lee/escribe el
// catálogo vía /api/catalog (lectura) y /api/admin/* (escritura,
// requiere sesión). Todo vanilla JS, sin build.

const ICONS = ["i-bolt", "i-chip", "i-code", "i-sensor", "i-battery", "i-gear", "i-shield", "i-truck", "i-star", "i-eye", "i-flame", "i-snow", "i-wind"];
const COLORS = [
  { key: "purple", label: "Morado" },
  { key: "dark", label: "Gris oscuro" },
  { key: "blue", label: "Azul" },
  { key: "orange", label: "Naranjo" },
  { key: "green", label: "Verde" },
  { key: "gray", label: "Gris" },
  { key: "red", label: "Rojo" },
  { key: "teal", label: "Verde azulado" },
  { key: "gold", label: "Dorado" },
  { key: "pink", label: "Rosado" },
];
const CLP = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });

let CATALOG = { categories: [], products: [] };
let editingProductId = null;
let pendingImageUrl = null;
let pendingDatasheets = []; // [{ name, url }], cantidad libre
let pendingVariants = []; // [{ name, originalPrice }], tallas opcionales
let editingCategorySlug = null;
let pendingCategoryImageUrl = null;

const root = document.getElementById("adminRoot");

async function api(path, options = {}) {
  const resp = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = await resp.json().catch(() => ({ ok: false, error: "Respuesta inválida del servidor." }));
  if (resp.status === 401) {
    window.location.href = "/login";
    throw new Error("No autenticado");
  }
  return data;
}

async function checkAuthAndLoad() {
  const me = await api("/api/admin/me");
  if (!me.authenticated) {
    window.location.href = "/login";
    return;
  }
  await loadCatalog();
  render();
}

async function loadCatalog() {
  const data = await api("/api/catalog");
  if (data.ok) CATALOG = { categories: data.categories, products: data.products };
}

function iconOptions(selected) {
  return ICONS.map((i) => `<option value="${i}" ${i === selected ? "selected" : ""}>${i}</option>`).join("");
}

function colorSwatches(selected) {
  return COLORS.map(
    (c) => `
      <label class="color-swatch-label" title="${c.label}">
        <input type="radio" name="catColor" value="${c.key}" ${c.key === selected ? "checked" : ""} />
        <span class="color-swatch cat-color-${c.key}"></span>
      </label>
    `
  ).join("");
}

function categoryOptions(selected) {
  return CATALOG.categories
    .map((c) => `<option value="${c.slug}" ${c.slug === selected ? "selected" : ""}>${c.label}</option>`)
    .join("");
}

function render() {
  // render() siempre reconstruye el input de búsqueda vacío: si no se
  // reseteara acá también, la tabla seguiría filtrada por un término
  // que ya no se ve en pantalla (p. ej. justo después de editar un
  // producto, que vuelve a llamar a render()).
  productSearchQuery = "";
  root.innerHTML = `
    <section class="admin-section">
      <h2>Categorías</h2>
      <div class="admin-category-layout">
        <form class="admin-form" id="categoryForm">
          <label>Nombre de la categoría</label>
          <input type="text" id="catLabel" placeholder="Ej: Climatización Industrial" required />
          <label>Ícono</label>
          <select id="catIcon">${iconOptions("i-gear")}</select>
          <label>Color</label>
          <div class="color-swatch-row" id="catColorRow">${colorSwatches("purple")}</div>
          <label>Foto (opcional, reemplaza el ícono)</label>
          <div id="catPhotoPreviewWrap"><div id="catPhotoPreview"></div></div>
          <input type="file" id="catPhoto" accept="image/png,image/jpeg,image/webp,image/gif" />
          <p class="quote-form-msg" id="catPhotoMsg"></p>
          <label>Descripción</label>
          <textarea id="catDescription" rows="3" placeholder="Texto que se muestra en la página de la categoría"></textarea>
          <button type="submit" class="btn btn-primary btn-block">+ Nueva categoría</button>
          <p class="quote-form-msg" id="catMsg"></p>
        </form>
        <div class="admin-category-stack" id="categoryGridAdmin"></div>
      </div>
    </section>

    <section class="admin-section">
      <h2>Productos</h2>
      <div class="admin-product-toolbar">
        <button type="button" class="btn btn-primary" id="newProductBtn">+ Nuevo producto</button>
        <div class="admin-search-wrap">
          <input type="text" id="productSearch" placeholder="Buscar producto por nombre o SKU..." autocomplete="off" />
          <div id="productSearchSuggestions" class="search-suggestions" hidden></div>
        </div>
      </div>
      <div id="productFormWrap"></div>
      <div style="overflow-x:auto;">
        <table class="admin-product-table">
          <thead id="productTableHead"></thead>
          <tbody id="productTableBody"></tbody>
        </table>
      </div>
    </section>
  `;

  renderCategories();
  renderProducts();

  document.getElementById("categoryForm").addEventListener("submit", handleCategorySubmit);
  document.getElementById("catPhoto").addEventListener("change", handleCategoryPhotoChange);
  document.getElementById("newProductBtn").addEventListener("click", () => openProductForm(null));
  document.getElementById("productSearch").addEventListener("input", handleProductSearchInput);
  document.getElementById("productSearch").addEventListener("keydown", (e) => {
    if (e.key === "Escape") hideProductSearchSuggestions();
  });

  syncCategoryStackHeight();
}

// El formulario de la izquierda manda: la columna de categorías nunca
// lo estira, solo se le fija el mismo alto (con scroll interno) una
// vez que el formulario ya está dibujado.
function syncCategoryStackHeight() {
  requestAnimationFrame(() => {
    const form = document.getElementById("categoryForm");
    const stack = document.getElementById("categoryGridAdmin");
    if (form && stack) {
      stack.style.maxHeight = `${form.offsetHeight}px`;
    }
  });
}

function renderCategories() {
  const grid = document.getElementById("categoryGridAdmin");
  grid.innerHTML = CATALOG.categories
    .map((c) => {
      const count = CATALOG.products.filter((p) => p.category_slug === c.slug).length;
      const catBadge = c.image_url
        ? `<img src="${c.image_url}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`
        : `<svg class="icon"><use href="#${c.icon}"/></svg>`;
      return `
        <div class="admin-category-row" data-slug="${c.slug}">
          <div class="cat-row-top">
            <div class="cat-row-left">
              <div class="cat-icon cat-color-${c.color}">${catBadge}</div>
              <h4>${c.label}</h4>
              <span class="cat-count">${count} producto(s)</span>
            </div>
            <div class="admin-row-actions">
              <button type="button" class="icon-btn primary" data-edit-category="${c.slug}" aria-label="Editar categoría"><svg class="icon"><use href="#i-edit"/></svg></button>
              ${
                c.slug !== "otros"
                  ? `<button type="button" class="icon-btn danger" data-delete-category="${c.slug}" aria-label="Eliminar categoría"><svg class="icon"><use href="#i-trash"/></svg></button>`
                  : ""
              }
            </div>
          </div>
          <div id="catDeleteConfirm-${c.slug}"></div>
        </div>
      `;
    })
    .join("");

  grid.querySelectorAll("[data-delete-category]").forEach((btn) => {
    btn.addEventListener("click", () => showDeleteCategoryConfirm(btn.dataset.deleteCategory));
  });
  grid.querySelectorAll("[data-edit-category]").forEach((btn) => {
    btn.addEventListener("click", () => openCategoryEdit(btn.dataset.editCategory));
  });
}

function renderCategoryPhotoPreview() {
  const wrap = document.getElementById("catPhotoPreviewWrap");
  if (!wrap) return;
  wrap.innerHTML = pendingCategoryImageUrl
    ? `
      <img class="thumb-preview" id="catPhotoPreview" src="${pendingCategoryImageUrl}" alt="" />
      <button type="button" class="btn btn-outline" id="catPhotoRemove" style="margin-top:8px;">Quitar foto</button>
    `
    : `<div id="catPhotoPreview"></div>`;
  const removeBtn = document.getElementById("catPhotoRemove");
  if (removeBtn) {
    removeBtn.addEventListener("click", () => {
      pendingCategoryImageUrl = "";
      renderCategoryPhotoPreview();
    });
  }
}

async function handleCategoryPhotoChange(e) {
  const file = e.target.files[0];
  if (!file) return;
  const msg = document.getElementById("catPhotoMsg");

  if (file.size > 4 * 1024 * 1024) {
    msg.textContent = "La imagen es muy pesada (máximo 4 MB).";
    msg.className = "quote-form-msg error";
    e.target.value = "";
    return;
  }

  msg.textContent = "Subiendo...";
  msg.className = "quote-form-msg";

  const reader = new FileReader();
  reader.onload = async () => {
    const dataUrl = reader.result;
    const dataBase64 = dataUrl.split(",")[1];
    const data = await api("/api/admin/upload", {
      method: "POST",
      body: JSON.stringify({ filename: file.name, contentType: file.type, dataBase64, folder: "categorias" }),
    });
    if (data.ok) {
      pendingCategoryImageUrl = data.url;
      renderCategoryPhotoPreview();
      msg.textContent = "Imagen subida.";
      msg.className = "quote-form-msg success";
    } else {
      msg.textContent = data.error;
      msg.className = "quote-form-msg error";
    }
  };
  reader.readAsDataURL(file);
}

function openCategoryEdit(slug) {
  const category = CATALOG.categories.find((c) => c.slug === slug);
  if (!category) return;
  editingCategorySlug = slug;

  document.getElementById("catLabel").value = category.label;
  document.getElementById("catIcon").value = category.icon;
  const colorRadio = document.querySelector(`#catColorRow input[value="${category.color}"]`);
  if (colorRadio) colorRadio.checked = true;
  pendingCategoryImageUrl = category.image_url || null;
  renderCategoryPhotoPreview();
  document.getElementById("catDescription").value = category.description || "";

  const submitBtn = document.querySelector("#categoryForm button[type=submit]");
  submitBtn.textContent = "Guardar cambios";

  let cancelBtn = document.getElementById("catCancelEdit");
  if (!cancelBtn) {
    cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.id = "catCancelEdit";
    cancelBtn.className = "btn btn-outline btn-block";
    cancelBtn.textContent = "Cancelar edición";
    submitBtn.insertAdjacentElement("afterend", cancelBtn);
    cancelBtn.addEventListener("click", resetCategoryForm);
  }

  document.getElementById("catLabel").focus();
  syncCategoryStackHeight();
}

function resetCategoryForm() {
  editingCategorySlug = null;
  pendingCategoryImageUrl = null;
  const form = document.getElementById("categoryForm");
  form.reset();
  renderCategoryPhotoPreview();
  document.getElementById("catPhotoMsg").textContent = "";
  document.querySelector("#categoryForm button[type=submit]").textContent = "+ Nueva categoría";
  const cancelBtn = document.getElementById("catCancelEdit");
  if (cancelBtn) cancelBtn.remove();
  syncCategoryStackHeight();
}

function showDeleteCategoryConfirm(slug) {
  const category = CATALOG.categories.find((c) => c.slug === slug);
  const count = CATALOG.products.filter((p) => p.category_slug === slug).length;
  const box = document.getElementById(`catDeleteConfirm-${slug}`);
  box.innerHTML = `
    <div class="delete-confirm-box">
      <p><strong>¿Eliminar "${category.label}"?</strong>${count > 0 ? ` Tiene ${count} producto(s).` : ""}</p>
      ${
        count > 0
          ? `
        <div class="choices">
          <label><input type="radio" name="mode-${slug}" value="reassign" checked /> Mover sus productos a "Otros"</label>
          <label><input type="radio" name="mode-${slug}" value="delete" /> Eliminar también sus productos</label>
        </div>`
          : ""
      }
      <div class="btn-row">
        <button type="button" class="btn btn-primary" data-confirm-delete-category="${slug}">Confirmar</button>
        <button type="button" class="btn btn-outline" data-cancel-delete-category="${slug}">Cancelar</button>
      </div>
    </div>
  `;
  box.querySelector(`[data-confirm-delete-category]`).addEventListener("click", async () => {
    const modeInput = box.querySelector(`input[name="mode-${slug}"]:checked`);
    const mode = modeInput ? modeInput.value : "delete";
    const data = await api(`/api/admin/categories?slug=${encodeURIComponent(slug)}&mode=${mode}`, { method: "DELETE" });
    if (data.ok) {
      await loadCatalog();
      render();
    } else {
      box.querySelector(".delete-confirm-box").insertAdjacentHTML("beforeend", `<p class="quote-form-msg error">${data.error}</p>`);
    }
  });
  box.querySelector(`[data-cancel-delete-category]`).addEventListener("click", () => {
    box.innerHTML = "";
  });
}

async function handleCategorySubmit(e) {
  e.preventDefault();
  const msg = document.getElementById("catMsg");
  const label = document.getElementById("catLabel").value.trim();
  const icon = document.getElementById("catIcon").value;
  const colorInput = document.querySelector('#catColorRow input[name="catColor"]:checked');
  const color = colorInput ? colorInput.value : "purple";
  const description = document.getElementById("catDescription").value.trim();
  if (!label) return;

  const payload = { label, icon, color, description, imageUrl: pendingCategoryImageUrl };

  const data = editingCategorySlug
    ? await api(`/api/admin/categories?slug=${encodeURIComponent(editingCategorySlug)}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      })
    : await api("/api/admin/categories", { method: "POST", body: JSON.stringify(payload) });

  if (data.ok) {
    editingCategorySlug = null;
    pendingCategoryImageUrl = null;
    await loadCatalog();
    render();
  } else {
    msg.textContent = data.error;
    msg.className = "quote-form-msg error";
  }
}

let productSort = { column: null, direction: "asc" };
let productSearchQuery = "";

const PRODUCT_SORT_COLUMNS = {
  title: { label: "Producto", type: "text", get: (p) => p.title || "" },
  sku: { label: "SKU", type: "text", get: (p) => p.code || "" },
  categoria: {
    label: "Categoría",
    type: "text",
    get: (p) => {
      const cat = CATALOG.categories.find((c) => c.slug === p.category_slug);
      return cat ? cat.label : p.category_slug || "";
    },
  },
  precio: { label: "Precio", type: "number", get: (p) => Number(p.price) || 0 },
  entrega: { label: "Entrega", type: "text", get: (p) => p.delivery_time || "" },
};

// Orden por defecto (sin columna elegida manualmente): categoría A-Z y,
// dentro de cada categoría, precio de menor a mayor.
function defaultProductCompare(a, b) {
  const catCmp = PRODUCT_SORT_COLUMNS.categoria
    .get(a)
    .localeCompare(PRODUCT_SORT_COLUMNS.categoria.get(b), "es", { sensitivity: "base" });
  if (catCmp !== 0) return catCmp;
  return (Number(a.price) || 0) - (Number(b.price) || 0);
}

function sortedProducts() {
  const { column, direction } = productSort;
  let list = [...CATALOG.products];
  if (productSearchQuery) {
    list = list.filter(
      (p) => normalizeSearch(p.title).includes(productSearchQuery) || normalizeSearch(p.code).includes(productSearchQuery)
    );
  }
  if (!column) {
    list.sort(defaultProductCompare);
    return list;
  }
  const config = PRODUCT_SORT_COLUMNS[column];
  list.sort((a, b) => {
    const va = config.get(a);
    const vb = config.get(b);
    const cmp = config.type === "number" ? va - vb : String(va).localeCompare(String(vb), "es", { sensitivity: "base" });
    return direction === "desc" ? -cmp : cmp;
  });
  return list;
}

function setProductSort(column) {
  if (productSort.column === column) {
    productSort.direction = productSort.direction === "asc" ? "desc" : "asc";
  } else {
    productSort.column = column;
    productSort.direction = "asc";
  }
  renderProducts();
}

function renderProductTableHead() {
  const thead = document.getElementById("productTableHead");
  const cols = [
    { key: "sku", label: "SKU" },
    { key: null, label: "Foto" },
    { key: "title", label: "Producto" },
    { key: "categoria", label: "Categoría" },
    { key: "precio", label: "Precio" },
    { key: "entrega", label: "Entrega" },
    { key: null, label: "Estado" },
    { key: null, label: "Acciones" },
  ];
  thead.innerHTML = `<tr>${cols
    .map((c) => {
      if (!c.key) return `<th>${c.label}</th>`;
      const active = productSort.column === c.key;
      const arrow = active ? (productSort.direction === "asc" ? (c.key === "precio" ? "↑" : "A→Z") : c.key === "precio" ? "↓" : "Z→A") : "";
      return `<th class="sortable-th${active ? " active" : ""}" data-sort-col="${c.key}">${c.label}${arrow ? ` <span class="sort-arrow">${arrow}</span>` : ""}</th>`;
    })
    .join("")}</tr>`;
  thead.querySelectorAll("[data-sort-col]").forEach((th) => {
    th.addEventListener("click", () => setProductSort(th.dataset.sortCol));
  });
}

function renderProducts() {
  renderProductTableHead();
  const tbody = document.getElementById("productTableBody");
  tbody.innerHTML = sortedProducts()
    .map((p) => {
      const cat = CATALOG.categories.find((c) => c.slug === p.category_slug);
      const thumb = p.image_url
        ? `<img class="admin-product-thumb" src="${p.image_url}" alt="" />`
        : `<div class="admin-product-thumb-icon cat-color-${cat ? cat.color : "gray"}"><svg class="icon"><use href="#${cat ? cat.icon : "i-gear"}"/></svg></div>`;
      return `
        <tr data-product-id="${p.id}">
          <td style="color:var(--body);font-size:12.5px;">${p.code}</td>
          <td>${thumb}</td>
          <td><a href="/${p.category_slug}/${p.slug}" target="_blank" rel="noopener" class="admin-product-link"><strong>${p.title}</strong></a></td>
          <td>${cat ? cat.label : p.category_slug}</td>
          <td>${
            Number(p.price) > 0
              ? CLP.format(p.price) + (Number(p.discount_percent) > 0 ? ` <span style="color:var(--body-soft);text-decoration:line-through;font-size:12px;">${CLP.format(p.original_price)}</span>` : "")
              : `<span style="color:var(--body-soft);">Pendiente de cotización</span>`
          }</td>
          <td>${p.delivery_time}</td>
          <td>
            <button type="button" class="status-pill ${p.is_active ? "status-online" : "status-offline"}" data-toggle-active="${p.id}" title="Click para cambiar">
              ${p.is_active ? "● En línea" : "● Offline"}
            </button>
          </td>
          <td class="admin-row-actions">
            <button type="button" class="icon-btn primary" data-edit-product="${p.id}" aria-label="Editar"><svg class="icon"><use href="#i-edit"/></svg></button>
            <button type="button" class="icon-btn danger" data-delete-product="${p.id}" aria-label="Eliminar"><svg class="icon"><use href="#i-trash"/></svg></button>
          </td>
        </tr>
      `;
    })
    .join("");

  tbody.querySelectorAll("[data-edit-product]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const product = CATALOG.products.find((p) => p.id === Number(btn.dataset.editProduct));
      openProductForm(product);
    });
  });
  tbody.querySelectorAll("[data-toggle-active]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const product = CATALOG.products.find((p) => p.id === Number(btn.dataset.toggleActive));
      btn.disabled = true;
      const data = await api(`/api/admin/products?id=${product.id}`, {
        method: "PUT",
        body: JSON.stringify({ isActive: !product.is_active }),
      });
      if (data.ok) {
        await loadCatalog();
        render();
      } else {
        btn.disabled = false;
      }
    });
  });
  tbody.querySelectorAll("[data-delete-product]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const product = CATALOG.products.find((p) => p.id === Number(btn.dataset.deleteProduct));
      if (!window.confirm(`¿Eliminar "${product.title}"? Esta acción no se puede deshacer.`)) return;
      const data = await api(`/api/admin/products?id=${product.id}`, { method: "DELETE" });
      if (data.ok) {
        await loadCatalog();
        render();
      }
    });
  });
}

function openProductForm(product) {
  editingProductId = product ? product.id : null;
  pendingImageUrl = product ? product.image_url : null;
  pendingDatasheets = product && Array.isArray(product.datasheets) ? [...product.datasheets] : [];
  pendingVariants =
    product && Array.isArray(product.variants) ? product.variants.map((v) => ({ name: v.name, originalPrice: v.originalPrice })) : [];
  const wrap = document.getElementById("productFormWrap");

  wrap.innerHTML = `
    <form class="admin-form" id="productForm" style="max-width:560px;">
      <label>Categoría</label>
      <select id="pfCategory">${categoryOptions(product ? product.category_slug : CATALOG.categories[0]?.slug)}</select>

      <label>Título</label>
      <input type="text" id="pfTitle" value="${product ? product.title.replace(/"/g, "&quot;") : ""}" required />

      <label>Descripción</label>
      <textarea id="pfDescription" rows="3">${product ? product.description : ""}</textarea>

      <label>Foto</label>
      ${pendingImageUrl ? `<img class="thumb-preview" id="pfPreview" src="${pendingImageUrl}" alt="" />` : `<div id="pfPreview"></div>`}
      <input type="file" id="pfPhoto" accept="image/png,image/jpeg,image/webp,image/gif" />
      <p class="quote-form-msg" id="pfPhotoMsg"></p>

      <label>Precio original (CLP, neto — sin IVA) — deja 0 para "pendiente de cotización"</label>
      <input type="number" id="pfOriginalPrice" min="0" value="${product ? product.original_price : ""}" required />

      <label class="checkbox-label">
        <input type="checkbox" id="pfHasVariants" ${pendingVariants.length > 0 ? "checked" : ""} />
        ¿Este producto tiene tallas?
      </label>

      <div id="pfVariantsSection" style="display:${pendingVariants.length > 0 ? "block" : "none"};">
        <label>Tallas — precio propio por talla</label>
        <div id="pfVariantsList"></div>
        <div class="row2">
          <input type="text" id="pfVariantName" placeholder="Nombre de la talla (ej: S, M, 42)" />
          <input type="number" id="pfVariantPrice" min="0" placeholder="Precio original de esa talla (CLP)" />
        </div>
        <button type="button" class="btn btn-outline" id="pfAddVariant" style="margin-bottom:8px;">+ Agregar talla</button>
        <p class="quote-form-msg" id="pfVariantsMsg"></p>
      </div>

      <label>Descuento (%) — se aplica por igual al precio original y al de cada talla</label>
      <input type="number" id="pfDiscount" min="0" max="95" value="${product ? product.discount_percent : 0}" />

      <label>Plazo de entrega</label>
      <input type="text" id="pfDelivery" placeholder="Ej: 30 días hábiles, Entrega inmediata" value="${product ? product.delivery_time : ""}" required />

      <label>Stock (opcional) — vacío = no se muestra stock en la ficha</label>
      <input type="number" id="pfStock" min="0" step="1" placeholder="Ej: 12" value="${product && product.stock != null ? product.stock : ""}" />

      <label>Fichas técnicas (PDF, opcional — puedes adjuntar varias)</label>
      <div id="pfDatasheetsList"></div>
      <input type="file" id="pfDatasheets" accept="application/pdf" multiple />
      <p class="quote-form-msg" id="pfDatasheetsMsg"></p>

      <div class="btn-row" style="display:flex; gap:10px;">
        <button type="submit" class="btn btn-primary">${product ? "Guardar cambios" : "Crear producto"}</button>
        <button type="button" class="btn btn-outline" id="cancelProductForm">Cancelar</button>
      </div>
      <p class="quote-form-msg" id="pfMsg"></p>
    </form>
  `;

  document.getElementById("pfPhoto").addEventListener("change", handlePhotoChange);
  document.getElementById("pfDatasheets").addEventListener("change", handleDatasheetsChange);
  renderDatasheetsList();
  document.getElementById("pfAddVariant").addEventListener("click", handleAddVariant);
  renderVariantsList();

  const hasVariantsCheckbox = document.getElementById("pfHasVariants");
  const originalPriceInput = document.getElementById("pfOriginalPrice");
  const variantsSection = document.getElementById("pfVariantsSection");
  function syncVariantsToggle() {
    originalPriceInput.disabled = hasVariantsCheckbox.checked;
    variantsSection.style.display = hasVariantsCheckbox.checked ? "block" : "none";
  }
  hasVariantsCheckbox.addEventListener("change", () => {
    if (!hasVariantsCheckbox.checked) {
      pendingVariants = [];
      renderVariantsList();
    }
    syncVariantsToggle();
  });
  syncVariantsToggle();

  document.getElementById("cancelProductForm").addEventListener("click", () => {
    wrap.innerHTML = "";
    editingProductId = null;
    pendingImageUrl = null;
    pendingDatasheets = [];
    pendingVariants = [];
  });
  document.getElementById("productForm").addEventListener("submit", handleProductSubmit);
}

function renderDatasheetsList() {
  const list = document.getElementById("pfDatasheetsList");
  if (!list) return;
  list.innerHTML = pendingDatasheets.length
    ? pendingDatasheets
        .map(
          (d, i) => `
            <div class="datasheet-row">
              <a href="${d.url}" target="_blank" rel="noopener">${d.name}</a>
              <button type="button" class="icon-btn danger" data-remove-datasheet="${i}" aria-label="Quitar ficha técnica"><svg class="icon"><use href="#i-trash"/></svg></button>
            </div>
          `
        )
        .join("")
    : `<p style="color:var(--body-soft);font-size:13px;margin:0 0 8px;">Sin fichas técnicas adjuntas.</p>`;

  list.querySelectorAll("[data-remove-datasheet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      pendingDatasheets.splice(Number(btn.dataset.removeDatasheet), 1);
      renderDatasheetsList();
    });
  });
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handleDatasheetsChange(e) {
  const files = Array.from(e.target.files || []);
  e.target.value = ""; // permite volver a elegir el mismo archivo después
  if (files.length === 0) return;

  const msg = document.getElementById("pfDatasheetsMsg");
  let hadError = false;

  for (const file of files) {
    if (file.type !== "application/pdf") {
      msg.textContent = `"${file.name}" no es un PDF, se omitió.`;
      msg.className = "quote-form-msg error";
      hadError = true;
      continue;
    }
    if (file.size > 4 * 1024 * 1024) {
      msg.textContent = `"${file.name}" pesa más de 4 MB, se omitió.`;
      msg.className = "quote-form-msg error";
      hadError = true;
      continue;
    }

    msg.textContent = `Subiendo "${file.name}"...`;
    msg.className = "quote-form-msg";

    const dataBase64 = await fileToBase64(file);
    const data = await api("/api/admin/upload", {
      method: "POST",
      body: JSON.stringify({ filename: file.name, contentType: file.type, dataBase64, folder: "fichas" }),
    });
    if (data.ok) {
      pendingDatasheets.push({ name: file.name, url: data.url });
      renderDatasheetsList();
    } else {
      msg.textContent = `No se pudo subir "${file.name}": ${data.error}`;
      msg.className = "quote-form-msg error";
      hadError = true;
    }
  }

  if (!hadError) {
    msg.textContent = "Fichas técnicas subidas.";
    msg.className = "quote-form-msg success";
  }
}

function renderVariantsList() {
  const list = document.getElementById("pfVariantsList");
  if (!list) return;
  list.innerHTML = pendingVariants.length
    ? pendingVariants
        .map(
          (v, i) => `
            <div class="datasheet-row">
              <span>${v.name} — ${CLP.format(v.originalPrice)}</span>
              <button type="button" class="icon-btn danger" data-remove-variant="${i}" aria-label="Quitar talla"><svg class="icon"><use href="#i-trash"/></svg></button>
            </div>
          `
        )
        .join("")
    : `<p style="color:var(--body-soft);font-size:13px;margin:0 0 8px;">Sin tallas: este producto usa un solo precio.</p>`;

  list.querySelectorAll("[data-remove-variant]").forEach((btn) => {
    btn.addEventListener("click", () => {
      pendingVariants.splice(Number(btn.dataset.removeVariant), 1);
      renderVariantsList();
    });
  });
}

function handleAddVariant() {
  const nameInput = document.getElementById("pfVariantName");
  const priceInput = document.getElementById("pfVariantPrice");
  const msg = document.getElementById("pfVariantsMsg");
  const name = nameInput.value.trim();
  const originalPrice = Number(priceInput.value);

  if (!name) {
    msg.textContent = "Ingresa el nombre de la talla.";
    msg.className = "quote-form-msg error";
    return;
  }
  if (!Number.isFinite(originalPrice) || originalPrice < 0) {
    msg.textContent = "El precio de la talla debe ser un número mayor o igual a 0.";
    msg.className = "quote-form-msg error";
    return;
  }

  pendingVariants.push({ name, originalPrice });
  nameInput.value = "";
  priceInput.value = "";
  msg.textContent = "";
  msg.className = "quote-form-msg";
  renderVariantsList();
}

async function handlePhotoChange(e) {
  const file = e.target.files[0];
  if (!file) return;
  const msg = document.getElementById("pfPhotoMsg");

  if (file.size > 4 * 1024 * 1024) {
    msg.textContent = "La imagen es muy pesada (máximo 4 MB).";
    msg.className = "quote-form-msg error";
    e.target.value = "";
    return;
  }

  msg.textContent = "Subiendo...";
  msg.className = "quote-form-msg";

  const reader = new FileReader();
  reader.onload = async () => {
    const dataUrl = reader.result;
    const dataBase64 = dataUrl.split(",")[1];
    const data = await api("/api/admin/upload", {
      method: "POST",
      body: JSON.stringify({ filename: file.name, contentType: file.type, dataBase64 }),
    });
    if (data.ok) {
      pendingImageUrl = data.url;
      const preview = document.getElementById("pfPreview");
      preview.outerHTML = `<img class="thumb-preview" id="pfPreview" src="${data.url}" alt="" />`;
      msg.textContent = "Imagen subida.";
      msg.className = "quote-form-msg success";
    } else {
      msg.textContent = data.error;
      msg.className = "quote-form-msg error";
    }
  };
  reader.readAsDataURL(file);
}

async function handleProductSubmit(e) {
  e.preventDefault();
  const msg = document.getElementById("pfMsg");
  const payload = {
    categorySlug: document.getElementById("pfCategory").value,
    title: document.getElementById("pfTitle").value.trim(),
    description: document.getElementById("pfDescription").value.trim(),
    originalPrice: document.getElementById("pfOriginalPrice").value,
    discountPercent: document.getElementById("pfDiscount").value,
    deliveryTime: document.getElementById("pfDelivery").value.trim(),
    imageUrl: pendingImageUrl,
    stock: document.getElementById("pfStock").value,
    datasheets: pendingDatasheets,
    variants: pendingVariants,
  };

  const data = editingProductId
    ? await api(`/api/admin/products?id=${editingProductId}`, { method: "PUT", body: JSON.stringify(payload) })
    : await api("/api/admin/products", { method: "POST", body: JSON.stringify(payload) });

  if (data.ok) {
    document.getElementById("productFormWrap").innerHTML = "";
    editingProductId = null;
    pendingImageUrl = null;
    pendingDatasheets = [];
    pendingVariants = [];
    await loadCatalog();
    render();
  } else {
    msg.textContent = data.error;
    msg.className = "quote-form-msg error";
  }
}

// Quita tildes/mayúsculas para comparar: sigue siendo coincidencia literal
// de caracteres (substring), nunca una búsqueda difusa/por relevancia.
function normalizeSearch(str) {
  return (str || "")
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

function hideProductSearchSuggestions() {
  const box = document.getElementById("productSearchSuggestions");
  box.hidden = true;
  box.innerHTML = "";
}

function handleProductSearchInput(e) {
  const query = e.target.value.trim();
  productSearchQuery = normalizeSearch(query);
  renderProducts();

  const box = document.getElementById("productSearchSuggestions");

  if (query.length < 2) {
    hideProductSearchSuggestions();
    return;
  }

  const q = normalizeSearch(query);
  const matches = CATALOG.products.filter(
    (p) => normalizeSearch(p.title).includes(q) || normalizeSearch(p.code).includes(q)
  );

  if (matches.length === 0) {
    box.innerHTML = `<div class="search-suggestion-empty">Sin coincidencias.</div>`;
    box.hidden = false;
    return;
  }

  box.innerHTML = matches
    .slice(0, 8)
    .map((p) => {
      const cat = CATALOG.categories.find((c) => c.slug === p.category_slug);
      return `
        <button type="button" class="search-suggestion-item" data-product-id="${p.id}">
          <strong>${p.title}</strong>
          <span>${cat ? cat.label : p.category_slug} · ${Number(p.price) > 0 ? CLP.format(p.price) : "Pendiente de cotización"}</span>
        </button>
      `;
    })
    .join("");
  box.hidden = false;

  box.querySelectorAll("[data-product-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.productId);
      document.getElementById("productSearch").value = "";
      productSearchQuery = "";
      renderProducts();
      hideProductSearchSuggestions();
      goToProductRow(id);
    });
  });
}

function goToProductRow(id) {
  const row = document.querySelector(`tr[data-product-id="${id}"]`);
  if (!row) return;
  row.scrollIntoView({ behavior: "smooth", block: "center" });
  row.classList.add("row-highlight");
  setTimeout(() => row.classList.remove("row-highlight"), 1600);
}

document.addEventListener("click", (e) => {
  if (!e.target.closest(".admin-search-wrap")) hideProductSearchSuggestions();
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await api("/api/admin/logout", { method: "POST" });
  window.location.href = "/login";
});

checkAuthAndLoad();
