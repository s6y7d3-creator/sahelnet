const ALLOWED_PREFIXES = ["+226", "+223", "+227"];
function normalizePhone(phone) {
  return String(phone || "").replace(/[^\d+]/g, "");
}
function isAllowedPhone(phone) {
  const p = normalizePhone(phone);
  return ALLOWED_PREFIXES.some(prefix => p.startsWith(prefix));
}
module.exports = { ALLOWED_PREFIXES, normalizePhone, isAllowedPhone };