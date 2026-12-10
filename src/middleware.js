const jwt = require("jsonwebtoken");
function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Connexion requise." });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || "dev-only-secret");
    next();
  } catch {
    return res.status(401).json({ error: "Session invalide." });
  }
}
function moderator(req, res, next) {
  if (req.user?.role !== "MODERATOR" && req.user?.role !== "ADMIN") {
    return res.status(403).json({ error: "Accès réservé à la modération." });
  }
  next();
}
module.exports = { auth, moderator };