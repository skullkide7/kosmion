const { getSessionFromReq } = require("../../lib/auth.js");

module.exports = async (req, res) => {
  const session = getSessionFromReq(req);
  res.status(200).json({ ok: true, authenticated: Boolean(session), email: session?.email || null });
};
