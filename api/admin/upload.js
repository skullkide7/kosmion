// Sube un archivo (foto de producto/categoría, o ficha técnica en PDF)
// a Vercel Blob. El sitio no tiene bundler (es HTML/JS plano a
// propósito), así que en vez del flujo de subida directa del
// navegador (que requiere empaquetar @vercel/blob/client), el
// navegador manda el archivo como base64 en un JSON normal y esta
// función lo decodifica y lo guarda server-side con @vercel/blob.
const { put } = require("@vercel/blob");
const { requireAdmin } = require("../../lib/auth.js");

const MAX_BYTES = 4 * 1024 * 1024; // margen bajo el límite de 4.5MB de Vercel Functions
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"]);
const FOLDERS = { categorias: "categorias", fichas: "fichas-tecnicas" };

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Método no permitido." });
    return;
  }
  if (!requireAdmin(req, res)) return;

  try {
    const { filename, contentType, dataBase64, folder } = req.body || {};
    if (!filename || !contentType || !dataBase64) {
      res.status(400).json({ ok: false, error: "Falta el archivo a subir." });
      return;
    }
    if (!ALLOWED_TYPES.has(contentType)) {
      res.status(400).json({ ok: false, error: "Formato no permitido (usa JPG, PNG, WEBP, GIF o PDF)." });
      return;
    }

    const buffer = Buffer.from(dataBase64, "base64");
    if (buffer.length > MAX_BYTES) {
      res.status(400).json({ ok: false, error: "El archivo es muy pesado (máximo 4 MB)." });
      return;
    }

    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-80);
    const safeFolder = FOLDERS[folder] || "productos";
    const blob = await put(`${safeFolder}/${Date.now()}-${safeName}`, buffer, {
      access: "public",
      contentType,
      addRandomSuffix: true,
    });

    res.status(200).json({ ok: true, url: blob.url });
  } catch (err) {
    console.error("Error en /api/admin/upload:", err);
    res.status(500).json({ ok: false, error: "No se pudo subir la imagen." });
  }
};
