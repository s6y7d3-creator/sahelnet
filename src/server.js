const admin = require('firebase-admin');
let fcmReady = false;
try {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const saObj = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({ credential: admin.credential.cert(saObj) });
    fcmReady = true;
  }
} catch (e) { console.error('FCM init err:', e.message); }
const webpush = require('web-push');
const VAPID_PUB = (process.env.VAPID_PUBLIC_KEY || '').replace(/[^A-Za-z0-9\-_]/g, '') || 'BAegsGOGB-QF4zmPjA-fghpii5YALij8P09-VgPiasy-WwPKdO643BYVAB-CXIxWlPBtgR8GZUIUo1nIG7Z-CqY';
const VAPID_PRIV = (process.env.VAPID_PRIVATE_KEY || '').replace(/[^A-Za-z0-9\-_]/g, '') || 'P6XGrXj82go5sAzXZX-l-Qqnwrslx6a3jo95Hr3sGi0';
try { webpush.setVapidDetails('mailto:sahelnet.officiel@gmail.com', VAPID_PUB, VAPID_PRIV); } catch (e) {}
const pushSubscriptions = new Map();
const fsPush = require('fs');
const pathPush = require('path');
const pushFile = pathPush.join(__dirname, '..', 'uploads', 'push-subs.json');
function loadPushSubs() {
  try {
    if (fsPush.existsSync(pushFile)) {
      const raw = JSON.parse(fsPush.readFileSync(pushFile, 'utf8'));
      for (const [k, arr] of Object.entries(raw)) pushSubscriptions.set(Number(k), new Set(arr));
    }
  } catch (e) {}
}
function savePushSubs() {
  try {
    const obj = {};
    for (const [k, set] of pushSubscriptions.entries()) obj[k] = Array.from(set);
    fsPush.writeFileSync(pushFile, JSON.stringify(obj), 'utf8');
  } catch (e) {}
}
loadPushSubs();
const nodemailer = require('nodemailer');
const express = require('express');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });
const path = require('path');
const fs = require('fs');

const app = express();
const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'sahelnet_secret_key_2026';

app.use((req, res, next) => { res.setHeader('Permissions-Policy', 'camera=*, microphone=*, display-capture=*'); next(); });
prisma.$executeRawUnsafe('CREATE TABLE IF NOT EXISTS "UserPresence" ("userId" INTEGER PRIMARY KEY, "lastSeen" BIGINT NOT NULL)').catch(() => {});
const snActiveUsers = new Map();
function snTouchPresence(uid) {
  const id = Number(uid);
  if (!id) return;
  const now = Date.now();
  snActiveUsers.set(id, now);
  prisma.$executeRawUnsafe('INSERT INTO "UserPresence" ("userId", "lastSeen") VALUES ($1, $2) ON CONFLICT ("userId") DO UPDATE SET "lastSeen" = $2', id, now).catch(() => {});
}
app.use((req, res, next) => {
  try {
    const h = req.headers.authorization || '';
    if (h.startsWith('Bearer ')) {
      const payload = jwt.verify(h.slice(7), JWT_SECRET);
      if (payload && payload.id) snTouchPresence(payload.id);
    }
  } catch {}
  next();
});
app.post('/api/presence/ping', (req, res) => {
  try {
    const h = req.headers.authorization || '';
    if (h.startsWith('Bearer ')) {
      const payload = jwt.verify(h.slice(7), JWT_SECRET);
      if (payload && payload.id) snTouchPresence(payload.id);
    }
  } catch {}
  res.json({ ok: true });
});
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use((req, res, next) => {
  if (req.path === '/' || req.path.endsWith('.html') || req.path.endsWith('.js')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  next();
});
app.use(express.static(path.join(__dirname, '../public')));

const uploadsDir = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = new CloudinaryStorage({ cloudinary, params: async (req, file) => ({ folder: 'sahelnet_uploads', resource_type: 'auto' }) });
const upload = multer({ storage, limits: { fileSize: 250 * 1024 * 1024 } });

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Non autorisÃ©' });
  const token = header.split(' ')[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token invalide' });
  }
}

async function createNotification(userId, actorId, type, message, postId = null) {
  if (userId === actorId) return;
  try {
    await prisma.notification.create({
      data: { userId, actorId, type, message, postId }
    });
  } catch (err) {
    console.error('Erreur notification:', err);
  }
}

// AUTH
const pendingRegistrations = new Map();

app.post('/api/auth/request-code', async (req, res) => {
  try {
    const rawName = String(req.body.name || '').trim();
    const cleanEmail = String(req.body.email || '').trim().toLowerCase();
    const cleanPhone = String(req.body.phone || '').replace(/[\s\-\.]+/g, '');
    const password = String(req.body.password || '');

    if (!rawName || !cleanEmail || !cleanPhone || !password) {
      return res.status(400).json({ error: 'Tous les champs (nom, email, téléphone AES, mot de passe) sont requis.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
    }
    if (!/^\+(226|223|227)\d{8}$/.test(cleanPhone)) {
      return res.status(400).json({ error: 'Numéro invalide : entrez 8 chiffres après +226 (BF), +223 (ML) ou +227 (NE).' });
    }

    const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existingEmail) {
      return res.status(400).json({ error: 'Cet email est déjà utilisé. Connectez-vous ou choisissez un autre email.' });
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const hashedPassword = await bcrypt.hash(password, 10);
    pendingRegistrations.set(cleanEmail, {
      name: rawName,
      email: cleanEmail,
      phone: cleanPhone,
      password: hashedPassword,
      code,
      expiresAt: Date.now() + 10 * 60 * 1000
    });

        let emailSent = false;
    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
      try {
        const transporter = nodemailer.createTransport({
          host: 'https://gmail.com',
          port: 587,
          secure: false,
          auth: { user: process.env.GMAIL_USER.trim(), pass: process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, '') }
        });
        await transporter.sendMail({
          from: '"SAHELNET" <' + process.env.GMAIL_USER + '>',
          to: cleanEmail,
          subject: code + ' est votre code de confirmation SAHELNET',
          html: '<div style="font-family:sans-serif;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">' +
                '<h2 style="color:#009E49;">Bienvenue sur SAHELNET 🌍</h2>' +
                '<p>Bonjour <strong>' + rawName + '</strong>,</p>' +
                '<p>Voici votre code de sécurité à 6 chiffres pour activer votre compte :</p>' +
                '<div style="font-size:28px;font-weight:900;letter-spacing:6px;background:#f1f5f9;padding:12px 20px;display:inline-block;border-radius:8px;color:#0f172a;">' + code + '</div>' +
                '<p style="color:#64748b;font-size:12px;margin-top:16px;">Ce code expire dans 10 minutes.</p></div>'
        });
        emailSent = true;
      } catch (mailErr) {
        console.error('[GMAIL ERROR]', mailErr);
      }
    }

    res.json({
      ok: true,
      email: cleanEmail,
      emailSent,
      demoCode: emailSent ? null : code,
      message: 'Votre code de confirmation SAHELNET : ' + code
    });
  } catch (e) {
    res.status(500).json({ error: 'Erreur lors de l’envoi du code : ' + (e && e.message ? e.message : '') });
  }
});

app.post('/api/auth/verify-code', async (req, res) => {
  try {
    const cleanEmail = String(req.body.email || '').trim().toLowerCase();
    const code = String(req.body.code || '').trim();
    const pending = pendingRegistrations.get(cleanEmail);

    if (!pending || Date.now() > pending.expiresAt) {
      return res.status(400).json({ error: 'Code expiré ou introuvable. Recommencez l’inscription.' });
    }
    if (pending.code !== code) {
      return res.status(400).json({ error: 'Code à 6 chiffres incorrect. Vérifiez et réessayez.' });
    }

    const loc = pending.phone.startsWith('+226') ? 'Burkina Faso' : (pending.phone.startsWith('+223') ? 'Mali' : 'Niger');
    const user = await prisma.user.create({
      data: { name: pending.name, email: pending.email, password: pending.password, location: loc }
    });
    pendingRegistrations.delete(cleanEmail);

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, bio: user.bio, avatar: user.avatar, location: user.location } });
  } catch (e) {
    res.status(500).json({ error: 'Erreur de validation du compte : ' + (e && e.message ? e.message : '') });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const rawName = String(req.body.name || '').trim();
    const cleanEmail = String(req.body.email || '').trim().toLowerCase();
    const cleanPhone = String(req.body.phone || '').replace(/[\s\-\.]+/g, '');
    const password = String(req.body.password || '');

    if (!rawName || !cleanEmail || !cleanPhone || !password) {
      return res.status(400).json({ error: 'Tous les champs (nom, email, téléphone AES, mot de passe) sont requis.' });
    }
    if (!/^\+(226|223|227)\d{8}$/.test(cleanPhone)) {
      return res.status(400).json({ error: 'Numéro invalide : entrez exactement 8 chiffres après +226 (BF), +223 (ML) ou +227 (NE).' });
    }

    const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existingEmail) return res.status(400).json({ error: 'Cet email est déjà utilisé. Connectez-vous ou choisissez un autre email.' });

    

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name: rawName, email: cleanEmail, password: hashedPassword, location: cleanPhone.startsWith('+226') ? 'Burkina Faso' : (cleanPhone.startsWith('+223') ? 'Mali' : 'Niger') }
    });
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, bio: user.bio, avatar: user.avatar, location: user.location } });
  } catch (e) {
    console.error('[REGISTER ERROR]', e);
    if (e && e.code === 'P2002') {
      return res.status(400).json({ error: 'Ce compte (email ou téléphone) existe déjà sur SAHELNET.' });
    }
    res.status(500).json({ error: 'Erreur inscription : ' + (e && e.message ? e.message : 'Vérifiez vos informations') });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = String(email || '').trim().toLowerCase(); const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) return res.status(400).json({ error: 'Identifiants incorrects' });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ error: 'Identifiants incorrects' });
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, bio: user.bio, avatar: user.avatar, location: user.location } });
  } catch (e) {
    res.status(500).json({ error: 'Erreur connexion' });
  }
});

app.get('/api/me', auth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, name: true, email: true, bio: true, avatar: true, coverImage: true, city: true, work: true, education: true, location: true, createdAt: true }
  });
  res.json(user);
});

// PROFILS UTILISATEURS
app.put('/api/profile', auth, upload.single('avatar'), async (req, res) => {
  try {
    const { name, bio, location } = req.body;
    const updateData = {};
    if (name && name.trim()) updateData.name = name.trim();
    if (bio !== undefined) updateData.bio = bio.trim();
    if (location !== undefined) updateData.location = location.trim();
    if (req.file) {
      updateData.avatar = req.file.path;
    }
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      select: { id: true, name: true, email: true, bio: true, avatar: true, location: true }
    });
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: 'Erreur mise Ã  jour profil' });
  }
});

app.get('/api/users/:id', auth, async (req, res) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    if (!targetId) return res.status(400).json({ error: 'ID invalide' });
    const user = await prisma.user.findUnique({
      where: { id: targetId },
      select: {
        id: true,
        name: true,
        bio: true,
        avatar: true,
        coverImage: true,
        city: true,
        work: true,
        education: true,
        location: true,
        createdAt: true,
        posts: {
          orderBy: [{ isSponsored: 'desc' }, { createdAt: 'desc' }],
          include: {
            author: { select: { id: true, name: true, avatar: true } },
            vitrine: true,
            likes: true,
            comments: {
              include: { user: { select: { id: true, name: true, avatar: true } } },
              orderBy: { createdAt: 'asc' }
            }
          }
        }
      }
    });
    if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
    res.json({
      ...user,
      isOnline: typeof isUserReallyOnline === 'function' ? isUserReallyOnline(user.id) : false,
      lastSeen: (typeof onlineUsersMap !== 'undefined' && onlineUsersMap.get(Number(user.id))) || null
    });
  } catch (e) {
    console.error('Erreur profil public:', e);
    res.status(500).json({ error: 'Erreur profil utilisateur' });
  }
});

// PUBLICATIONS
require('./stories')(app, prisma, auth, upload);
require('./admin')(app, prisma, auth);
require('./voice')(app, prisma, auth, upload);
require('./live')(app, prisma, auth, upload);
require('./community-plus')(app, prisma, auth, upload);
require('./academy-visio-files')(app, prisma, auth, upload, cloudinary);
app.get('/api/posts', auth, async (req, res) => {
  try {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { id: true, name: true, avatar: true } }, vitrine: true,
        likes: true,
        comments: {
          include: { user: { select: { id: true, name: true, avatar: true } } },
          orderBy: { createdAt: 'asc' }
        }
      }
    });
    res.json(posts.map(p => ({ ...p, mediaUrls: JSON.parse(p.mediaUrls || '[]') })));
  } catch (e) {
    res.status(500).json({ error: 'Erreur chargement publications' });
  }
});

app.post('/api/posts', auth, upload.array('media', 10), async (req, res) => {
  try {
    const { content, priceFcfa, category, country, vitrineId } = req.body;
    let mediaUrls = (req.files || []).map(f => f.path);
    if (req.body && req.body.directUrls) {
      const list = Array.isArray(req.body.directUrls) ? req.body.directUrls : JSON.parse(req.body.directUrls);
      mediaUrls = mediaUrls.concat(list.filter(Boolean));
    }
    if ((!content || !content.trim()) && mediaUrls.length === 0) {
      return res.status(400).json({ error: 'Contenu ou mÃ©dia requis' });
    }
    const post = await prisma.post.create({
      data: {
        content: content ? content.trim() : '',
        mediaUrls: JSON.stringify(mediaUrls),
        authorId: req.user.id
      },
      include: {
        author: { select: { id: true, name: true, avatar: true } }, vitrine: true,
        likes: true,
        comments: true
      }
    });
    res.json({ ...post, mediaUrls });
  } catch (e) {
    res.status(500).json({ error: 'Erreur crÃ©ation publication' });
  }
});


app.post('/api/posts/:id/view', auth, async (req, res) => {
  try {
    const updated = await prisma.post.update({ where: { id: parseInt(req.params.id) }, data: { viewsCount: { increment: 1 } } });
    res.json({ ok: true, viewsCount: updated.viewsCount });
  } catch (e) { res.status(500).json({ error: 'Erreur vues' }); }
});

app.post('/api/posts/:id/like', auth, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post) return res.status(404).json({ error: 'Post introuvable' });

    const existing = await prisma.like.findUnique({
      where: { userId_postId: { userId: req.user.id, postId } }
    });
    if (existing) {
      await prisma.like.delete({ where: { id: existing.id } });
      return res.json({ liked: false });
    } else {
      await prisma.like.create({ data: { userId: req.user.id, postId } });
      const actor = await prisma.user.findUnique({ where: { id: req.user.id } });
      await createNotification(post.authorId, req.user.id, 'LIKE', `${actor.name} a aimÃ© votre publication.`, postId);
      return res.json({ liked: true });
    }
  } catch (e) {
    res.status(500).json({ error: 'Erreur like' });
  }
});

app.post('/api/posts/:id/comments', auth, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const { content, priceFcfa, category, country, vitrineId } = req.body;
    if (!content || !content.trim()) return res.status(400).json({ error: 'Commentaire vide' });
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post) return res.status(404).json({ error: 'Post introuvable' });

    const comment = await prisma.comment.create({
      data: { content: content.trim(), userId: req.user.id, postId },
      include: { user: { select: { id: true, name: true, avatar: true } } }
    });
    await createNotification(post.authorId, req.user.id, 'COMMENT', `${comment.user.name} a commentÃ© votre publication.`, postId);
    res.json(comment);
  } catch (e) {
    res.status(500).json({ error: 'Erreur commentaire' });
  }
});

// AMIS & DEMANDES
app.post('/api/users/offline', auth, async (req, res) => {
  const id = Number(req.user.id);
  snActiveUsers.delete(id);
  onlineUsersMap.delete(id);
  await prisma.$executeRawUnsafe('DELETE FROM "UserPresence" WHERE "userId" = $1', id).catch(() => {});
  res.json({ ok: true });
});
app.get('/api/giga-segment', async (req, res) => {
  try {
    const target = String(req.query.u || '');
    if (!target.startsWith('https://cloudinary.com')) return res.status(400).end();
    const r = await fetch(target);
    if (!r.ok) return res.status(r.status).end();
    const buf = Buffer.from(await r.arrayBuffer());
    const clean = (buf.length > 8 && buf[0] === 0x50 && buf[1] === 0x4B && buf[2] === 0x03 && buf[3] === 0x04) ? buf.subarray(8) : buf;
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(clean);
  } catch (e) { res.status(500).end(); }
});
app.get('/api/users', auth, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { id: { not: req.user.id } },
      select: { id: true, name: true, avatar: true, location: true }
    });
    const requests = await prisma.friendRequest.findMany({ where: { OR: [{ senderId: req.user.id }, { receiverId: req.user.id }] } }); const dbRows = await prisma.$queryRawUnsafe('SELECT "userId", "lastSeen" FROM "UserPresence"').catch(() => []); const dbMap = new Map(dbRows.map(r => [Number(r.userId), Number(r.lastSeen)]));
    markUserOnline(req.user.id);
    const result = users.map(u => {
      const reqFound = requests.find(r =>
        (r.senderId === req.user.id && r.receiverId === u.id) ||
        (r.receiverId === req.user.id && r.senderId === u.id)
      );
      let relation = 'NONE';
      let requestId = null;
      if (reqFound) {
        requestId = reqFound.id;
        if (reqFound.status === 'ACCEPTED') relation = 'FRIENDS';
        else if (reqFound.senderId === req.user.id) relation = 'SENT';
        else relation = 'RECEIVED';
      }
      return { ...u, relation, requestId, isOnline: isUserReallyOnline(u.id) || ((Date.now() - Math.max(snActiveUsers.get(Number(u.id)) || 0, dbMap.get(Number(u.id)) || 0)) < 60000), lastSeen: onlineUsersMap.get(Number(u.id)) || null };
    });
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: 'Erreur utilisateurs' });
  }
});

app.post('/api/friends/request', auth, async (req, res) => {
  try {
    const { receiverId } = req.body;
    const existing = await prisma.friendRequest.findFirst({
      where: {
        OR: [
          { senderId: req.user.id, receiverId },
          { senderId: receiverId, receiverId: req.user.id }
        ]
      }
    });
    if (existing) return res.status(400).json({ error: 'Demande dÃ©jÃ  existante' });
    const fr = await prisma.friendRequest.create({
      data: { senderId: req.user.id, receiverId }
    });
    const actor = await prisma.user.findUnique({ where: { id: req.user.id } });
    await createNotification(receiverId, req.user.id, 'FRIEND_REQUEST', `${actor.name} vous a envoyÃ© une demande d'ami.`);
    res.json(fr);
  } catch (e) {
    res.status(500).json({ error: 'Erreur demande ami' });
  }
});

app.post('/api/friends/respond', auth, async (req, res) => {
  try {
    const { requestId, action } = req.body;
    const fr = await prisma.friendRequest.findUnique({ where: { id: requestId } });
    if (!fr || fr.receiverId !== req.user.id) return res.status(404).json({ error: 'Demande introuvable' });

    if (action === 'ACCEPT' || action === 'ACCEPTED') {
      await prisma.friendRequest.update({ where: { id: requestId }, data: { status: 'ACCEPTED' } });
      const actor = await prisma.user.findUnique({ where: { id: req.user.id } });
      await createNotification(fr.senderId, req.user.id, 'FRIEND_ACCEPT', `${actor.name} a acceptÃ© votre demande d'ami.`);
      res.json({ status: 'ACCEPTED' });
    } else {
      await prisma.friendRequest.delete({ where: { id: requestId } });
      res.json({ status: 'REJECTED' });
    }
  } catch (e) {
    res.status(500).json({ error: 'Erreur rÃ©ponse ami' });
  }
});

// MESSAGERIE PRIVÃ‰E
app.get('/api/messages/unread-count', auth, async (req, res) => {
  const count = await prisma.message.count({
    where: { receiverId: req.user.id, read: false }
  });
  res.json({ count });
});

app.get('/api/messages/:friendId', auth, async (req, res) => {
  try {
    const friendId = parseInt(req.params.friendId);
    await prisma.message.updateMany({
      where: { senderId: friendId, receiverId: req.user.id, read: false },
      data: { read: true }
    });
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: req.user.id, receiverId: friendId },
          { senderId: friendId, receiverId: req.user.id }
        ]
      },
      orderBy: { createdAt: 'asc' }
    });
    res.json(messages);
  } catch (e) {
    res.status(500).json({ error: 'Erreur messages' });
  }
});

app.post('/api/messages', auth, async (req, res) => {
  try {
    const { receiverId, content } = req.body;
    if (!content || !content.trim()) return res.status(400).json({ error: 'Message vide' });
    const destId = parseInt(receiverId, 10);
    const msg = await prisma.message.create({
      data: { senderId: req.user.id, receiverId: destId, content: content.trim() }
    });
    await createNotification(destId, req.user.id, 'message', '💬 ' + content.trim().slice(0, 80), null);
    res.json(msg);
  } catch (e) {
    res.status(500).json({ error: 'Erreur envoi message' });
  }
});

// NOTIFICATIONS
app.get('/api/notifications', auth, async (req, res) => {
  try {
    const notifs = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { actor: { select: { id: true, name: true, avatar: true } } }
    });
    const unreadCount = await prisma.notification.count({
      where: { userId: req.user.id, read: false }
    });
    res.json({ notifications: notifs, unreadCount });
  } catch (e) {
    res.status(500).json({ error: 'Erreur notifications' });
  }
});

app.delete('/api/notifications/:id', auth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.notification.deleteMany({ where: { id, userId: req.user.id } });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Erreur suppression notification' });
  }
});

app.delete('/api/notifications', auth, async (req, res) => {
  try {
    await prisma.notification.deleteMany({ where: { userId: req.user.id } });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Erreur suppression notifications' });
  }
});

app.get('/api/push/public-key', (req, res) => {
  res.json({ publicKey: VAPID_PUB });
});

app.post('/api/push/test', auth, async (req, res) => {
  await sendBackgroundPush(req.user.id, {
    title: 'SAHELNET • Test réussi !',
    body: 'Vos notifications hors-appli et écran verrouillé sont actives.',
    type: 'test',
    badgeCount: 1
  });
  res.json({ ok: true });
});

app.post('/api/push/ping-now', auth, async (req, res) => {
  try {
    const subs = await prisma.pushSubscription.findMany({ where: { userId: Number(req.user.id) } });
    if (!subs.length) return res.json({ ok: false, detail: 'Aucun appareil enregistre en base' });
    const results = [];
    for (const sub of subs) {
      try {
        const r = await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title: 'SAHELNET • Test Direct', body: 'Si vous voyez ceci, le reveil appli fermee fonctionne !', type: 'test', badgeCount: 1 })
        );
        results.push({ status: r.statusCode, ok: true });
      } catch (err) {
        results.push({ status: err.statusCode || 500, ok: false, error: err.body || err.message });
      }
    }
    res.json({ ok: true, results });
  } catch (e) {
    res.status(500).json({ ok: false, detail: e.message });
  }
});

app.post('/api/fcm/register', auth, async (req, res) => {
  try {
    const token = String((req.body && req.body.token) || '').trim();
    if (!token) return res.status(400).json({ error: 'Token vide' });
    const ep = 'fcm://' + token;
    await prisma.pushSubscription.deleteMany({ where: { userId: Number(req.user.id), endpoint: { startsWith: 'fcm://' }, NOT: { endpoint: ep } } }).catch(() => {});
    await prisma.pushSubscription.upsert({
      where: { endpoint: ep },
      update: { userId: Number(req.user.id), p256dh: 'fcm', auth: 'fcm' },
      create: { userId: Number(req.user.id), endpoint: ep, p256dh: 'fcm', auth: 'fcm' }
    });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Err FCM' });
  }
});

app.post('/api/push/subscribe', auth, async (req, res) => { try { const sub = req.body && req.body.subscription; if (!sub || !sub.endpoint || !sub.keys) return res.status(400).json({ error: 'Invalid' }); await prisma.pushSubscription.deleteMany({ where: { userId: Number(req.user.id), NOT: { endpoint: sub.endpoint } } }).catch(() => {});
  await prisma.pushSubscription.upsert({ where: { endpoint: sub.endpoint }, update: { userId: Number(req.user.id), p256dh: sub.keys.p256dh, auth: sub.keys.auth }, create: { userId: Number(req.user.id), endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth } }); res.json({ ok: true }); } catch (e) { res.status(500).json({ error: 'Err' }); } });

app.get('/api/pulse/summary', auth, async (req, res) => {
  try {
        const sinceIso = req.query.videoSince ? new Date(Number(req.query.videoSince)) : new Date(Date.now() - 24 * 3600 * 1000);
    const validSince = isNaN(sinceIso.getTime()) ? new Date(Date.now() - 24 * 3600 * 1000) : sinceIso;
    const newVideosCount = await prisma.post.count({
      where: {
        userId: { not: req.user.id },
        createdAt: { gt: validSince },
        OR: [
          { mediaType: 'video' },
          { mediaUrl: { contains: '/video/' } },
          { mediaUrl: { endsWith: '.mp4' } }
        ]
      }
    }).catch(() => 0);
        const lastPostObj = await prisma.post.findFirst({ orderBy: { id: 'desc' }, select: { id: true } }).catch(() => null);
    const latestPostId = lastPostObj ? lastPostObj.id : 0;
    const appBuild = 'v87-20261230';
    const pushDevicesCount = await prisma.pushSubscription.count({ where: { userId: req.user.id } }).catch(() => 0);
    const fcmDevicesCount = await prisma.pushSubscription.count({ where: { userId: req.user.id, endpoint: { startsWith: 'fcm://' } } }).catch(() => 0);
    const [unreadNotifs, unreadMsgs, latestNotifs] = await Promise.all([
      prisma.notification.count({ where: { userId: req.user.id, read: false } }),
      prisma.message.count({ where: { receiverId: req.user.id, read: false } }),
      prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: { actor: { select: { id: true, name: true, avatar: true } } }
      })
    ]);
    res.json({
      totalUnread: unreadNotifs + unreadMsgs,
      unreadNotifs,
      unreadMsgs,
      pushDevicesCount, latestPostId, appBuild, newVideosCount, fcmDevicesCount, fcmReady,
      latest: latestNotifs
    });
  } catch (e) {
    res.status(500).json({ error: 'Erreur pulse' });
  }
});

app.post('/api/notifications/read-all', auth, async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, read: false },
      data: { read: true }
    });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Erreur lecture notifications' });
  }
});

const PORT = process.env.PORT || 3000;

// --- VITRINES SAHEL-PRO, COUVERTURE & SPONSORING MOBILE MONEY ---
app.post('/api/profile/cover', auth, upload.single('cover'), async (req, res) => {
  try {
    const imgUrl = req.body.coverData || (req.file ? req.file.path : null);
    if (!imgUrl) return res.status(400).json({ error: 'Image requise' });
    const user = await prisma.user.update({ where: { id: req.user.id }, data: { coverImage: imgUrl } });
    return res.json({ coverImage: user.coverImage });
  } catch (err) { return res.status(500).json({ error: err.message }); }
});
app.post('/api/profile/cover-old', auth, upload.single('cover'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Image requise' });
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { coverImage: req.file.path },
    });
    res.json({ coverImage: user.coverImage });
  } catch (err) { res.status(500).json({ error: err.message }); }
});


// --- PROFIL FACEBOOK DETAILS, AMIS & DIRECT LIVE AES ---
app.put('/api/profile/details', auth, async (req, res) => {
  try {
    const { name, city, work, education, bio } = req.body;
    const data = {};
    if (name && name.trim()) data.name = name.trim();
    if (bio !== undefined) data.bio = bio;
    if (city !== undefined) data.city = city;
    if (work !== undefined) data.work = work;
    if (education !== undefined) data.education = education;
    let user;
    try {
      user = await prisma.user.update({ where: { id: req.user.id }, data });
    } catch (e) {
      const safe = {};
      if (data.name) safe.name = data.name;
      if (data.bio !== undefined) safe.bio = data.bio;
      user = await prisma.user.update({ where: { id: req.user.id }, data: safe });
    }
    res.json(Object.assign(user, { city, work, education }));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/friends', auth, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { id: { not: req.user.id } },
      take: 40,
      select: { id: true, name: true, avatar: true, bio: true, country: true }
    });
    const dbRows = await prisma.$queryRawUnsafe('SELECT "userId", "lastSeen" FROM "UserPresence"').catch(() => []); const dbMap = new Map(dbRows.map(r => [Number(r.userId), Number(r.lastSeen)])); res.json(users.map(u => { const t = Math.max(snActiveUsers.get(Number(u.id)) || 0, dbMap.get(Number(u.id)) || 0); return { ...u, isOnline: (Date.now() - t) < 60000 }; }));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

const onlineUsersMap = new Map();
function markUserOnline(userId) {
  if (userId) onlineUsersMap.set(Number(userId), Date.now());
}
function isUserReallyOnline(userId) {
  const ts = onlineUsersMap.get(Number(userId));
  return Boolean(ts && (Date.now() - ts) < 45000);
}
app.post('/api/presence/ping', auth, (req, res) => {
  markUserOnline(req.user.id);
  res.json({ ok: true });
});
app.post('/api/presence/offline', auth, (req, res) => {
  onlineUsersMap.delete(Number(req.user.id));
  res.json({ ok: true });
});
const activeLives = new Map();
app.get('/api/lives', auth, (req, res) => {
  const now = Date.now();
  const list = [];
  for (const [id, l] of activeLives.entries()) {
    if (now - l.updatedAt > 20000) { activeLives.delete(id); continue; }
    list.push({ id, title: l.title, host: l.host, viewers: l.viewers.size });
  }
  res.json(list);
});

app.post('/api/lives/start', auth, async (req, res) => {
  try {
    const u = await prisma.user.findUnique({ where: { id: req.user.id }, select: { id: true, name: true, avatar: true } });
    const id = 'live_' + req.user.id + '_' + Date.now();
    activeLives.set(id, { id, title: req.body.title || 'En direct sur SAHELNET AES', host: u, frame: null, viewers: new Set(), comments: [], updatedAt: Date.now() });
    res.json({ id });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/lives/:id/frame', auth, (req, res) => {
  const l = activeLives.get(req.params.id);
  if (!l) return res.status(404).json({ error: 'Direct introuvable' });
  l.frame = req.body.frame;
  l.updatedAt = Date.now();
  res.json({ viewers: l.viewers.size, comments: l.comments.slice(-25) });
});

app.get('/api/lives/:id/stream', auth, (req, res) => {
  const l = activeLives.get(req.params.id);
  if (!l) return res.status(404).json({ error: 'Direct termine' });
  l.viewers.add(req.user.id);
  res.json({ id: l.id, title: l.title, host: l.host, frame: l.frame, viewers: l.viewers.size, comments: l.comments.slice(-25) });
});

app.post('/api/lives/:id/comment', auth, async (req, res) => {
  const l = activeLives.get(req.params.id);
  if (!l) return res.status(404).json({ error: 'Direct termine' });
  const u = await prisma.user.findUnique({ where: { id: req.user.id }, select: { name: true } });
  if (req.body.text && req.body.text.trim()) {
    l.comments.push({ user: u ? u.name : 'Membre', text: req.body.text.trim() });
  }
  res.json({ ok: true });
});

app.post('/api/lives/:id/stop', auth, upload.single('replay'), async (req, res) => {
  const l = activeLives.get(req.params.id);
  activeLives.delete(req.params.id);
  try {
    if (req.file) {
      await prisma.post.create({
        data: {
          content: '🔴 Rediffusion Direct AES : ' + (l ? l.title : 'Live SAHELNET'),
          mediaUrl: req.file.path,
          mediaType: 'VIDEO',
          authorId: req.user.id
        }
      });
    }
  } catch (e) {}
  res.json({ ok: true });
});

app.get('/api/vitrines', auth, async (req, res) => {
  try {
    const vitrines = await prisma.vitrine.findMany({
      orderBy: { createdAt: 'desc' },
      include: { owner: { select: { id: true, name: true } } },
    });
    res.json(vitrines);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/vitrines', auth, upload.single('logo'), async (req, res) => {
  try {
    const { name, category, city, country, whatsapp, description } = req.body;
    if (!name || !category || !city) return res.status(400).json({ error: 'Nom, catÃ©gorie et ville requis' });
    const vitrine = await prisma.vitrine.create({
      data: {
        name,
        category,
        city,
        country: country || 'Burkina Faso',
        whatsapp: whatsapp || '',
        description: description || '',
        logo: req.file ? req.file.path : null,
        ownerId: req.user.id,
      },
    });
    res.json(vitrine);
  } catch (err) { res.status(500).json({ error: err.message }); }
});



// PAIEMENT REEL MOBILE MONEY (CINETPAY BURKINA / MALI / NIGER)
app.post('/api/payments/cinetpay/init', auth, async (req, res) => {
  try {
    const { amountFcfa, purpose, targetId, description } = req.body;
    const amount = parseInt(amountFcfa);
    if (!amount || amount < 100) return res.status(400).json({ error: 'Montant minimum 100 FCFA' });

    const apiKey = process.env.CINETPAY_API_KEY;
    const siteId = process.env.CINETPAY_SITE_ID;
    const txId = 'SN-' + purpose + '-' + targetId + '-' + req.user.id + '-' + Date.now();
    const baseUrl = req.protocol + '://' + req.get('host');

    if (!apiKey || !siteId) {
      return res.json({ mode: 'SIMULATION', transactionId: txId, message: 'Clés CinetPay non configurées sur Render (mode test actif).' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const cpRes = await fetch('https://' + 'api-checkout.cinetpay.com' + '/v2/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apikey: apiKey,
        site_id: siteId,
        transaction_id: txId,
        amount: amount,
        currency: 'XOF',
        description: description || 'Paiement SAHELNET AES',
        notify_url: baseUrl + '/api/payments/cinetpay/webhook',
        return_url: baseUrl + '/',
        channels: 'MOBILE_MONEY',
        customer_name: user?.name || 'Membre SAHELNET',
        customer_email: user?.email || 'contact@sahelnet.com',
        customer_phone_number: user?.phone || '+22600000000',
        metadata: JSON.stringify({ purpose, targetId, senderId: req.user.id, amount })
      })
    });
    const cpData = await cpRes.json();
    if (cpData.code === '201' && cpData.data?.payment_url) {
      return res.json({ mode: 'LIVE', paymentUrl: cpData.data.payment_url, transactionId: txId });
    }
    res.status(400).json({ error: cpData.message || 'Erreur initialisation CinetPay' });
  } catch (e) {
    res.status(500).json({ error: 'Erreur passerelle Mobile Money' });
  }
});

app.post('/api/payments/cinetpay/webhook', async (req, res) => {
  try {
    const txId = req.body.cpm_trans_id || req.body.transaction_id;
    const apiKey = process.env.CINETPAY_API_KEY;
    const siteId = process.env.CINETPAY_SITE_ID;
    if (!txId || !apiKey || !siteId) return res.sendStatus(200);

    const checkRes = await fetch('https://' + 'api-checkout.cinetpay.com' + '/v2/payment/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apikey: apiKey, site_id: siteId, transaction_id: txId })
    });
    const check = await checkRes.json();
    if (check.code === '00' && check.data?.status === 'ACCEPTED') {
      const meta = JSON.parse(check.data.metadata || '{}');
      if (meta.purpose === 'TIP' && meta.targetId) {
        await prisma.user.update({ where: { id: parseInt(meta.targetId) }, data: { earningsFcfa: { increment: parseInt(meta.amount) } } });
        await createNotification(parseInt(meta.targetId), parseInt(meta.senderId), 'TIP', `Vous avez reçu un soutien Mobile Money réel de ${meta.amount} FCFA !`);
      } else if (meta.purpose === 'SPONSOR' && meta.targetId) {
        await prisma.post.update({ where: { id: parseInt(meta.targetId) }, data: { isSponsored: true } });
      }
    }
    res.sendStatus(200);
  } catch (e) {
    res.sendStatus(200);
  }
});

app.post('/api/creators/tip', auth, async (req, res) => {
  try {
    const { creatorId, postId, amountFcfa, operator } = req.body;
    const amount = parseInt(amountFcfa);
    const cId = parseInt(creatorId);
    if (!amount || amount <= 0 || !cId) return res.status(400).json({ error: 'Montant invalide' });
    const tip = await prisma.creatorTip.create({
      data: { amountFcfa: amount, operator: operator || 'Mobile Money', senderId: req.user.id, creatorId: cId, postId: postId ? parseInt(postId) : null }
    });
    await prisma.user.update({ where: { id: cId }, data: { earningsFcfa: { increment: amount } } });
    res.json({ ok: true, tip });
  } catch (e) {
    res.status(500).json({ error: 'Erreur envoi soutien' });
  }
});


app.post('/api/creators/withdraw', auth, async (req, res) => {
  try {
    const { amountFcfa, operator, phone } = req.body;
    const amount = parseInt(amountFcfa);
    if (!amount || amount < 500 || !operator || !phone) {
      return res.status(400).json({ error: 'Minimum 500 FCFA, opérateur et numéro AES requis.' });
    }
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user || (user.earningsFcfa || 0) < amount) {
      return res.status(400).json({ error: 'Solde FCFA insuffisant pour ce retrait.' });
    }
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: { earningsFcfa: { decrement: amount } }
    });
    const ref = 'WD-' + operator.toUpperCase().slice(0, 3) + '-' + Date.now();
    await prisma.notification.create({
      data: { userId: req.user.id, actorId: req.user.id, type: 'WITHDRAW', message: `Retrait de ${amount} FCFA demandé vers ${operator} (${phone}) - Réf: ${ref}` }
    });
    res.json({ ok: true, newBalance: updated.earningsFcfa, ref });
  } catch (e) {
    res.status(500).json({ error: 'Erreur demande de retrait' });
  }
});


// ENREGISTREMENT PAIEMENT MOBILE MONEY (EN ATTENTE DU SMS)
app.post('/api/payments/submit-sms', auth, async (req, res) => {
  try {
    const { smsRef, amountFcfa, operator, country, purpose, targetId } = req.body;
    const cleanRef = (smsRef || '').trim().toUpperCase();
    const amount = parseInt(amountFcfa);
    if (!cleanRef || cleanRef.length < 5 || !amount) {
      return res.status(400).json({ error: 'Référence SMS invalide.' });
    }
    const existing = await prisma.mobilePayment.findUnique({ where: { smsRef: cleanRef } });
    if (existing) {
      return res.status(400).json({ error: 'Cette référence SMS a déjà été utilisée.' });
    }
    const tx = await prisma.mobilePayment.create({
      data: { smsRef: cleanRef, amountFcfa: amount, operator: operator || 'Orange Money', country: country || 'BF', purpose, targetId: parseInt(targetId), senderId: req.user.id, status: 'PENDING' }
    });
    res.json({ ok: true, status: 'PENDING', id: tx.id });
  } catch (e) {
    res.status(500).json({ error: 'Erreur enregistrement référence SMS' });
  }
});

// WEBHOOK SMS AUTOMATIQUE 24H/24 (APPELE PAR TON TELEPHONE ANDROID 67360154)
app.post('/api/payments/sms-webhook', async (req, res) => {
  try {
    const secret = process.env.SMS_WEBHOOK_SECRET || 'SAHELNET_AES_2026';
    if ((req.headers['x-sms-secret'] || req.body.secret) !== secret) {
      return res.status(401).json({ error: 'Clé secrète invalide' });
    }
    const text = (req.body.text || req.body.message || req.body.sms || '').toUpperCase();
    if (!text) return res.status(400).json({ error: 'Texte SMS vide' });

    const pendingList = await prisma.mobilePayment.findMany({ where: { status: 'PENDING' } });
    let matched = null;
    for (const tx of pendingList) {
      if (text.includes(tx.smsRef) && text.includes(String(tx.amountFcfa))) {
        matched = tx;
        break;
      }
    }
    if (!matched) return res.json({ ok: true, matched: false });

    await prisma.mobilePayment.update({ where: { id: matched.id }, data: { status: 'CONFIRMED', rawSms: text } });

    if (matched.purpose === 'SPONSOR') {
      await prisma.post.update({ where: { id: matched.targetId }, data: { isSponsored: true } });
      await createNotification(matched.senderId, matched.senderId, 'SPONSOR', `Votre sponsoring de ${matched.amountFcfa} FCFA (Réf: ${matched.smsRef}) est activé automatiquement !`);
    } else if (matched.purpose === 'TIP') {
      await prisma.user.update({ where: { id: matched.targetId }, data: { earningsFcfa: { increment: matched.amountFcfa } } });
      await createNotification(matched.targetId, matched.senderId, 'TIP', `Soutien Mobile Money vérifié de ${matched.amountFcfa} FCFA reçu !`);
    }
    res.json({ ok: true, matched: true, ref: matched.smsRef });
  } catch (e) {
    res.status(500).json({ error: 'Erreur webhook SMS' });
  }
});

app.post('/api/posts/:id/sponsor', auth, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const { operator, phone, days, amountFcfa } = req.body;
    if (!operator || !phone || !days) {
      return res.status(400).json({ error: 'OpÃ©rateur Mobile Money, numÃ©ro et durÃ©e requis.' });
    }
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post || post.authorId !== req.user.id) {
      return res.status(403).json({ error: 'Vous ne pouvez sponsoriser que vos propres publications.' });
    }
    const until = new Date();
    until.setDate(until.getDate() + parseInt(days));
    const paymentRef = operator.toUpperCase() + '-' + Date.now();

    const updated = await prisma.post.update({
      where: { id: postId },
      data: {
        isSponsored: true,
        sponsoredUntil: until,
        sponsorPlan: amountFcfa + ' FCFA (' + days + 'j via ' + operator + ')',
        paymentRef,
      },
    });
    res.json({ ok: true, post: updated, paymentRef });
  } catch (err) { res.status(500).json({ error: err.message }); }
});


// --- SIGNATURE UPLOAD DIRECT CLOUDINARY (VIDEOS LONGUES ILLIMITEES) ---
app.get('/api/upload/signature', auth, (req, res) => {
  try {
    const timestamp = Math.round(new Date().getTime() / 1000);
    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder: 'sahelnet_uploads' },
      process.env.CLOUDINARY_API_SECRET
    );
    res.json({
      timestamp,
      signature,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- PUBLICATION DIRECTE DEPUIS URL CLOUDINARY (LONGUES VIDEOS & REELS) ---
app.post('/api/posts/direct', auth, async (req, res) => {
  try {
    const { content, mediaUrl, mediaType, priceFcfa, category, country, postType, audience, groupId } = req.body;
    const post = await prisma.post.create({
      data: {
        content: content || '',
        mediaUrl: mediaUrl || null,
        mediaType: mediaType || null,
        priceFcfa: priceFcfa ? parseInt(priceFcfa) : null,
        category: category || 'GENERAL',
        country: country || 'Burkina Faso',
        postType: postType || 'STANDARD',
        audience: audience || 'PUBLIC',
        groupId: groupId ? parseInt(groupId) : null,
        authorId: req.user.id,
      },
      include: { author: { select: { id: true, name: true, avatar: true } }, likes: true, comments: true },
    });
    res.json(post);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- MODIFIER & SUPPRIMER UNE PUBLICATION ---
app.put('/api/posts/:id', auth, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post || post.authorId !== req.user.id) return res.status(403).json({ error: 'Non autorisé' });
    const updated = await prisma.post.update({
      where: { id: postId },
      data: { content: req.body.content ?? post.content, audience: req.body.audience ?? post.audience },
    });
    res.json(updated);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/posts/:id', auth, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post || post.authorId !== req.user.id) return res.status(403).json({ error: 'Non autorisé' });
    await prisma.comment.deleteMany({ where: { postId } });
    await prisma.like.deleteMany({ where: { postId } });
    await prisma.post.delete({ where: { id: postId } });
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- GROUPES COMMUNAUTAIRES AES ---
app.get('/api/groups', auth, async (req, res) => {
  try {
    const groups = await prisma.group.findMany({
      orderBy: { createdAt: 'desc' },
      include: { members: true, _count: { select: { members: true, posts: true } } },
    });
    res.json(groups);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/groups', auth, async (req, res) => {
  try {
    const { name, description, privacy, country } = req.body;
    if (!name) return res.status(400).json({ error: 'Nom du groupe requis' });
    const group = await prisma.group.create({
      data: {
        name,
        description: description || '',
        privacy: privacy || 'PUBLIC',
        country: country || 'Burkina Faso',
        creatorId: req.user.id,
        members: { create: { userId: req.user.id, role: 'ADMIN' } },
      },
    });
    res.json(group);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/groups/:id/join', auth, async (req, res) => {
  try {
    const groupId = parseInt(req.params.id);
    await prisma.groupMember.upsert({
      where: { groupId_userId: { groupId, userId: req.user.id } },
      update: {},
      create: { groupId, userId: req.user.id, role: 'MEMBER' },
    });
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- MONETISATION CREATEURS (SOUTIEN / POURBOIRES FCFA) ---
app.post('/api/creators/:id/tip', auth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.id);
    const { amountFcfa, operator, postId } = req.body;
    const amount = parseInt(amountFcfa);
    if (!amount || amount < 100) return res.status(400).json({ error: 'Montant minimum : 100 FCFA' });
    await prisma.creatorTip.create({
      data: { amountFcfa: amount, operator: operator || 'Mobile Money', senderId: req.user.id, creatorId, postId: postId ? parseInt(postId) : null },
    });
    const creator = await prisma.user.update({
      where: { id: creatorId },
      data: { earningsFcfa: { increment: amount } },
    });
    res.json({ ok: true, earningsFcfa: creator.earningsFcfa });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- PROFIL COMPLET (VILLE, TRAVAIL, ETUDES, BIO) ---
app.post('/api/profile/details', auth, async (req, res) => {
  try {
    const { bio, city, work, education } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { bio, city, work, education },
    });
    res.json(user);
  } catch (err) { res.status(500).json({ error: err.message }); }
});


// === RELAIS TEMPS REEL VISIOCONFERENCE (WEBRTC + CHAT + PARTICIPANTS) ===
const visioLiveRooms = new Map();
function getVisioRoomState(slug) {
  const key = String(slug || 'SAHELNET-CONF-AES').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!visioLiveRooms.has(key)) {
    visioLiveRooms.set(key, { peers: new Map(), signals: [], messages: [] });
  }
  const rm = visioLiveRooms.get(key);
  const now = Date.now();
  for (const [pid, info] of rm.peers.entries()) {
    if (now - info.lastSeen > 25000) rm.peers.delete(pid);
  }
  rm.signals = rm.signals.filter(s => now - s.ts < 20000);
  if (rm.messages.length > 100) rm.messages = rm.messages.slice(-100);
  return rm;
}

app.post('/api/visio/:slug/media', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const rm = getVisioRoomState(req.params.slug); if (!rm.hostPeerId && peerId && !leave) rm.hostPeerId = peerId; if (rm.ended && !leave) { return res.json({ ok: false, ended: true, message: 'Cette visioconférence est terminée. Ce lien a expiré.' }); }
  const { peerId, frame, audio } = req.body || {};
  if (peerId && rm.peers.has(String(peerId))) {
    const p = rm.peers.get(String(peerId));
    if (frame) { p.frame = String(frame); p.frameTs = Date.now(); }
    if (audio) { p.audio = String(audio); p.audioTs = Date.now(); }
  }
  const media = [];
  const now = Date.now();
  for (const [pid, p] of rm.peers.entries()) {
    if (pid === String(peerId)) continue;
    media.push({
      peerId: pid,
      frame: (p.frame && now - (p.frameTs || 0) < 5000) ? p.frame : null,
      audio: (p.audio && now - (p.audioTs || 0) < 3000) ? p.audio : null,
      audioTs: p.audioTs || 0
    });
  }
  res.json({ ok: true, media });
});

app.post('/api/visio/:slug/screen', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const rm = getVisioRoomState(req.params.slug); if (!rm.hostPeerId && peerId && !leave) rm.hostPeerId = peerId; if (rm.ended && !leave) { return res.json({ ok: false, ended: true, message: 'Cette visioconférence est terminée. Ce lien a expiré.' }); }
  const { active, author, frame } = req.body || {};
  if (active === false) {
    rm.screen = null;
  } else if (frame) {
    const nextSeq = (rm.screen && rm.screen.seq ? rm.screen.seq : 0) + 1;
    rm.screen = { author: String(author || 'Conférencier'), frame: String(frame), ts: Date.now(), seq: nextSeq };
  }
  const valid = rm.screen && (Date.now() - rm.screen.ts < 25000) ? rm.screen : null;
  res.json({ ok: true, screen: valid });
});

app.post('/api/visio/:slug/signal', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  const rm = getVisioRoomState(req.params.slug); if (!rm.hostPeerId && peerId && !leave) rm.hostPeerId = peerId; if (rm.ended && !leave) { return res.json({ ok: false, ended: true, message: 'Cette visioconférence est terminée. Ce lien a expiré.' }); }
  const { peerId, userKey, name, hand, target, signal, chat, leave } = req.body || {};
  const pid = peerId ? String(peerId) : '';
  const uKey = String(userKey || name || pid).trim().toLowerCase();
  if (leave && pid) {
    rm.peers.delete(pid);
    for (const [k, v] of rm.peers.entries()) { if (v.userKey === uKey) rm.peers.delete(k); }
    return res.json({ ok: true, activeScreen: rm.activeScreen || null, stopSeq: rm.stopSeq || 0, peers: Array.from(rm.peers.values()), signals: [], messages: rm.messages });
  }
  if (pid) {
    for (const [k, v] of rm.peers.entries()) {
      if (k !== pid && v.userKey === uKey) rm.peers.delete(k);
    }
    rm.peers.set(pid, { peerId: pid, userKey: uKey, name: String(name || 'Participant'), hand: !!hand, lastSeen: Date.now() });
  }
  if (signal && pid) {
    rm.signals.push({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), from: pid, fromName: String(name || 'Participant'), target: target ? String(target) : null, signal, ts: Date.now() });
  }
  if (chat && String(chat).trim()) {
    rm.messages.push({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 6), author: String(name || 'Participant'), text: String(chat).trim().slice(0, 500), ts: Date.now() });
  }
  const peers = Array.from(rm.peers.values());
  const signals = rm.signals.filter(s => s.from !== pid && (!s.target || s.target === pid));
  res.json({ ok: true, peers, signals, messages: rm.messages });
});

async function ensureFounderAccount() {
  try {
    const founderEmail = 'admin@sahelnet.bf';
    const exists = await prisma.user.findUnique({ where: { email: founderEmail } });
    if (!exists) {
      const pw = await bcrypt.hash('Sahelnet2026!', 10);
      await prisma.user.create({
        data: {
          name: 'Administrateur SAHELNET',
          email: founderEmail,
          phone: '+22667360154',
          password: pw,
          bio: 'Fondateur & Administrateur SAHELNET AES'
        }
      });
      console.log('Compte fondateur admin@sahelnet.bf initialise.');
    }
  } catch (e) { console.error('Seed founder:', e.message); }
}
app.listen(PORT, () => {
  ensureFounderAccount();
  console.log(`Serveur SAHELNET dÃ©marrÃ© sur http://localhost:${PORT}`);
});
































































