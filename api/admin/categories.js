const { requireAdmin } = require("../../lib/auth.js");
const { createCategory, updateCategory, deleteCategory, OTROS_SLUG, COLORS } = require("../../lib/catalog.js");

const ICONS = ["i-bolt", "i-chip", "i-code", "i-sensor", "i-battery", "i-gear", "i-shield", "i-truck", "i-star", "i-eye", "i-flame", "i-snow", "i-wind"];

module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    if (req.method === "POST") {
      const { label, icon, description, color, imageUrl } = req.body || {};
      if (!label || !label.trim()) {
        res.status(400).json({ ok: false, error: "El nombre de la categoría es obligatorio." });
        return;
      }
      const category = await createCategory({
        label: label.trim(),
        icon: ICONS.includes(icon) ? icon : "i-gear",
        description: (description || "").trim(),
        color: COLORS.includes(color) ? color : undefined,
        imageUrl: imageUrl || null,
      });
      res.status(200).json({ ok: true, category });
      return;
    }

    if (req.method === "PUT") {
      const slug = req.query?.slug;
      if (!slug) {
        res.status(400).json({ ok: false, error: "Falta el slug de la categoría a editar." });
        return;
      }
      const { label, icon, description, color, imageUrl } = req.body || {};
      if (label != null && !label.trim()) {
        res.status(400).json({ ok: false, error: "El nombre de la categoría es obligatorio." });
        return;
      }
      const category = await updateCategory(slug, {
        label: label != null ? label.trim() : undefined,
        icon: ICONS.includes(icon) ? icon : undefined,
        description: description != null ? description.trim() : undefined,
        color: COLORS.includes(color) ? color : undefined,
        imageUrl: imageUrl != null ? imageUrl : undefined,
      });
      res.status(200).json({ ok: true, category });
      return;
    }

    if (req.method === "DELETE") {
      const slug = req.query?.slug;
      const mode = req.query?.mode === "reassign" ? "reassign" : "delete";
      if (!slug) {
        res.status(400).json({ ok: false, error: "Falta el slug de la categoría a eliminar." });
        return;
      }
      if (slug === OTROS_SLUG) {
        res.status(400).json({ ok: false, error: 'No se puede eliminar la categoría "Otros".' });
        return;
      }
      await deleteCategory(slug, mode);
      res.status(200).json({ ok: true });
      return;
    }

    res.status(405).json({ ok: false, error: "Método no permitido." });
  } catch (err) {
    console.error("Error en /api/admin/categories:", err);
    res.status(400).json({ ok: false, error: err.message || "No se pudo completar la operación." });
  }
};
