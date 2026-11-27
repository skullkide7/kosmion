// Función serverless (Vercel, runtime Node.js) para el formulario de
// contacto del sitio: valida los datos, aplica el mismo control
// anti-spam que /api/cotizar (comparten la cuota diaria real de
// Resend) y envía el mensaje directo a la casilla del vendedor.
const company = require("../cotizador/src/company.js");
const { sendContactEmail } = require("../cotizador/src/email.js");
const { checkAndRecord, RateLimitError } = require("../cotizador/src/rate-limit.js");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_STRING = 300;
const MAX_MESSAGE = 3000;

function clean(value, max = MAX_STRING) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length > 0) {
    return fwd.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Método no permitido." });
    return;
  }

  try {
    const body = req.body || {};
    const email = clean(body.email).toLowerCase();
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ ok: false, error: "El email no es válido." });
      return;
    }
    const message = clean(body.message, MAX_MESSAGE);
    if (!message) {
      res.status(400).json({ ok: false, error: "Cuéntanos qué estás buscando antes de enviar." });
      return;
    }

    await checkAndRecord(getClientIp(req));

    await sendContactEmail(
      {
        name: clean(body.name),
        contactName: clean(body.contactName),
        email,
        phone: clean(body.phone),
        rut: clean(body.rut),
        message,
      },
      company
    );

    res.status(200).json({ ok: true });
  } catch (err) {
    if (err instanceof RateLimitError) {
      res.status(429).json({ ok: false, error: err.message });
    } else {
      console.error("Error en /api/contacto:", err);
      res.status(500).json({ ok: false, error: "No pudimos enviar tu mensaje. Intenta nuevamente en unos minutos." });
    }
  }
};
