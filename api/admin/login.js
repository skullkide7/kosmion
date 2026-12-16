const { checkPassword, createSessionCookie } = require("../../lib/auth.js");
const { checkAndRecord, RateLimitError } = require("../../cotizador/src/rate-limit.js");

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length > 0) return fwd.split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Método no permitido." });
    return;
  }
  try {
    // Reusa el limitador de /api/cotizar (misma IP, mismo control) para
    // frenar intentos de fuerza bruta contra el login.
    await checkAndRecord(getClientIp(req));
  } catch (err) {
    if (err instanceof RateLimitError) {
      res.status(429).json({ ok: false, error: "Demasiados intentos. Espera un momento." });
      return;
    }
    // Sin limitador no se aceptan intentos: si la base de datos falla,
    // dejarlos pasar permitiría probar contraseñas sin tope.
    console.error("Error en el limitador de /api/admin/login:", err);
    res.status(503).json({ ok: false, error: "No pudimos iniciar sesión. Intenta nuevamente en unos minutos." });
    return;
  }

  const { email, password } = req.body || {};
  if (!checkPassword(email, password)) {
    res.status(401).json({ ok: false, error: "Email o contraseña incorrectos." });
    return;
  }

  res.setHeader("Set-Cookie", createSessionCookie(email));
  res.status(200).json({ ok: true });
};
