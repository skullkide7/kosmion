// Sesión de administrador: una cookie firmada (HMAC), sin tabla de
// sesiones ni proveedor externo — hay un solo administrador (cuenta
// fija por email + contraseña hasheada en variables de entorno).
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const COOKIE_NAME = "kosmion_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 horas

function sign(payload) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("Falta SESSION_SECRET en el entorno.");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verify(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;
  const [body, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  const sigBuf = Buffer.from(sig || "", "base64url");
  const expBuf = Buffer.from(expected, "base64url");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function checkPassword(email, password) {
  const adminEmail = (process.env.ADMIN_EMAIL || "").toLowerCase();
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (!hash || !adminEmail) throw new Error("Falta configurar ADMIN_EMAIL/ADMIN_PASSWORD_HASH.");
  if ((email || "").toLowerCase() !== adminEmail) return false;
  return bcrypt.compareSync(password || "", hash);
}

function createSessionCookie(email) {
  const token = sign({ email, exp: Date.now() + SESSION_TTL_MS });
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  return `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
}

function clearSessionCookie() {
  return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}

function getSessionFromReq(req) {
  const cookieHeader = req.headers.cookie || "";
  const match = cookieHeader
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(COOKIE_NAME + "="));
  if (!match) return null;
  return verify(match.slice(COOKIE_NAME.length + 1));
}

// Devuelve la sesión si es válida; si no, ya respondió 401 y retorna null
// (el caller debe simplemente `return` cuando esto da null).
function requireAdmin(req, res) {
  const session = getSessionFromReq(req);
  if (!session) {
    res.status(401).json({ ok: false, error: "No autenticado." });
    return null;
  }
  return session;
}

module.exports = {
  checkPassword,
  createSessionCookie,
  clearSessionCookie,
  getSessionFromReq,
  requireAdmin,
  COOKIE_NAME,
};
