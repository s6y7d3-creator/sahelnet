const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
const SETTINGS_FILE = path.join(DATA_DIR, 'user_settings.json');

function readSettings() {
  try {
    if (!fs.existsSync(SETTINGS_FILE)) return {};
    return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
  } catch { return {}; }
}

function writeSettings(db) {
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(db, null, 2), 'utf8');
}

const DEFAULT_PREFS = {
  language: 'fr',
  theme: 'light',
  postAudience: 'PUBLIC',
  messagePrivacy: 'EVERYONE',
  onlineStatus: true,
  readReceipts: true,
  loginAlerts: true,
  notifSound: true,
  notifMessages: true,
  notifFriends: true,
  notifMarket: true,
  blockedUsers: []
};

module.exports = function mountFacebookSettings(app, prisma, auth) {
  app.get('/api/settings/me', auth, async (req, res) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { id: true, name: true, email: true, bio: true, avatar: true, city: true, location: true, work: true, education: true, createdAt: true }
      });
      const db = readSettings();
      const prefs = { ...DEFAULT_PREFS, ...(db[String(req.user.id)] || {}) };
      res.json({ user, prefs });
    } catch (e) {
      res.status(500).json({ error: 'Erreur chargement paramètres' });
    }
  });

  app.put('/api/settings/profile', auth, async (req, res) => {
    try {
      const { name, email, bio, city, location, work, education } = req.body || {};
      const data = {};
      if (name && name.trim()) data.name = name.trim();
      if (email && email.trim()) data.email = email.trim().toLowerCase();
      if (typeof bio === 'string') data.bio = bio.trim();
      if (typeof city === 'string') data.city = city.trim();
      if (typeof location === 'string') data.location = location.trim();
      if (typeof work === 'string') data.work = work.trim();
      if (typeof education === 'string') data.education = education.trim();
      const updated = await prisma.user.update({
        where: { id: req.user.id },
        data,
        select: { id: true, name: true, email: true, bio: true, avatar: true, city: true, location: true, work: true, education: true }
      });
      res.json({ ok: true, user: updated });
    } catch (e) {
      res.status(400).json({ error: e.code === 'P2002' ? 'Cet email est déjà utilisé.' : 'Erreur mise à jour profil' });
    }
  });

  app.put('/api/settings/password', auth, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body || {};
      if (!currentPassword || !newPassword || newPassword.length < 6) {
        return res.status(400).json({ error: 'Nouveau mot de passe requis (6 caractères minimum).' });
      }
      const user = await prisma.user.findUnique({ where: { id: req.user.id } });
      const ok = await bcrypt.compare(currentPassword, user.password);
      if (!ok) return res.status(401).json({ error: 'Ancien mot de passe incorrect.' });
      const hash = await bcrypt.hash(newPassword, 10);
      await prisma.user.update({ where: { id: req.user.id }, data: { password: hash } });
      res.json({ ok: true });
    } catch (e) {
      res.status(500).json({ error: 'Erreur changement mot de passe' });
    }
  });

  app.put('/api/settings/prefs', auth, (req, res) => {
    try {
      const db = readSettings();
      const key = String(req.user.id);
      db[key] = { ...DEFAULT_PREFS, ...(db[key] || {}), ...(req.body || {}) };
      writeSettings(db);
      res.json({ ok: true, prefs: db[key] });
    } catch (e) {
      res.status(500).json({ error: 'Erreur sauvegarde préférences' });
    }
  });

  app.get('/api/settings/export', auth, async (req, res) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { id: true, name: true, email: true, bio: true, city: true, location: true, work: true, education: true, createdAt: true }
      });
      const posts = await prisma.post.findMany({ where: { authorId: req.user.id }, orderBy: { createdAt: 'desc' } });
      const db = readSettings();
      res.json({ exportedAt: new Date().toISOString(), platform: 'SAHELNET AES', user, prefs: db[String(req.user.id)] || DEFAULT_PREFS, postsCount: posts.length, posts });
    } catch (e) {
      res.status(500).json({ error: 'Erreur export données' });
    }
  });

  app.delete('/api/settings/account', auth, async (req, res) => {
    try {
      await prisma.post.deleteMany({ where: { authorId: req.user.id } });
      await prisma.user.delete({ where: { id: req.user.id } });
      res.json({ ok: true });
    } catch (e) {
      res.status(500).json({ error: 'Impossible de supprimer le compte pour le moment.' });
    }
  });
};