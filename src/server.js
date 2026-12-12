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

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

const uploadsDir = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = new CloudinaryStorage({ cloudinary, params: async (req, file) => ({ folder: 'sahelnet_uploads', resource_type: file.mimetype.startsWith('video/') ? 'video' : 'image' }) });
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Non autorisé' });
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
app.post('/api/auth/register', async (req, res) => {
  try {
    
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) return res.status(400).json({ error: 'Tous les champs (nom, email, téléphone AES, mot de passe) sont requis.' });
    const cleanPhone = phone.replace(/\s+/g, '');
    if (!/^\+(226|223|227)\d{8}$/.test(cleanPhone)) {
      return res.status(400).json({ error: 'Accès refusé : SAHELNET est réservé aux numéros du Burkina Faso (+226), du Mali (+223) et du Niger (+227) à 8 chiffres.' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(400).json({ error: 'Email déjà utilisé' });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, phone: cleanPhone, password: hashedPassword }
    });
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, bio: user.bio, avatar: user.avatar, location: user.location } });
  } catch (e) {
    res.status(500).json({ error: 'Erreur inscription' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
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
    select: { id: true, name: true, email: true, bio: true, avatar: true, location: true, createdAt: true }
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
    res.status(500).json({ error: 'Erreur mise à jour profil' });
  }
});

app.get('/api/users/:id', auth, async (req, res) => {
  try {
    const targetId = parseInt(req.params.id);
    const user = await prisma.user.findUnique({
      where: { id: targetId },
      select: {
        id: true,
        name: true,
        bio: true,
        avatar: true,
        location: true,
        createdAt: true,
        posts: {
          orderBy: [{ isSponsored: 'desc' }, { createdAt: 'desc' }],
          include: {
            author: { select: { id: true, name: true, avatar: true, phone: true } }, vitrine: true,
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

    const friendsCount = await prisma.friendRequest.count({
      where: {
        status: 'ACCEPTED',
        OR: [{ senderId: targetId }, { receiverId: targetId }]
      }
    });

    const formattedPosts = user.posts.map(p => ({
      ...p,
      mediaUrls: JSON.parse(p.mediaUrls || '[]')
    }));

    res.json({ ...user, posts: formattedPosts, friendsCount });
  } catch (e) {
    res.status(500).json({ error: 'Erreur chargement profil' });
  }
});

// PUBLICATIONS
app.get('/api/posts', auth, async (req, res) => {
  try {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { id: true, name: true, avatar: true, phone: true } }, vitrine: true,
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
    const mediaUrls = (req.files || []).map(f => f.path);
    if ((!content || !content.trim()) && mediaUrls.length === 0) {
      return res.status(400).json({ error: 'Contenu ou média requis' });
    }
    const post = await prisma.post.create({
      data: {
        content: content ? content.trim() : '',
        mediaUrls: JSON.stringify(mediaUrls),
        authorId: req.user.id
      },
      include: {
        author: { select: { id: true, name: true, avatar: true, phone: true } }, vitrine: true,
        likes: true,
        comments: true
      }
    });
    res.json({ ...post, mediaUrls });
  } catch (e) {
    res.status(500).json({ error: 'Erreur création publication' });
  }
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
      await createNotification(post.authorId, req.user.id, 'LIKE', `${actor.name} a aimé votre publication.`, postId);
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
    await createNotification(post.authorId, req.user.id, 'COMMENT', `${comment.user.name} a commenté votre publication.`, postId);
    res.json(comment);
  } catch (e) {
    res.status(500).json({ error: 'Erreur commentaire' });
  }
});

// AMIS & DEMANDES
app.get('/api/users', auth, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { id: { not: req.user.id } },
      select: { id: true, name: true, avatar: true, location: true }
    });
    const requests = await prisma.friendRequest.findMany({
      where: { OR: [{ senderId: req.user.id }, { receiverId: req.user.id }] }
    });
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
      return { ...u, relation, requestId };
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
    if (existing) return res.status(400).json({ error: 'Demande déjà existante' });
    const fr = await prisma.friendRequest.create({
      data: { senderId: req.user.id, receiverId }
    });
    const actor = await prisma.user.findUnique({ where: { id: req.user.id } });
    await createNotification(receiverId, req.user.id, 'FRIEND_REQUEST', `${actor.name} vous a envoyé une demande d'ami.`);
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

    if (action === 'ACCEPT') {
      await prisma.friendRequest.update({ where: { id: requestId }, data: { status: 'ACCEPTED' } });
      const actor = await prisma.user.findUnique({ where: { id: req.user.id } });
      await createNotification(fr.senderId, req.user.id, 'FRIEND_ACCEPT', `${actor.name} a accepté votre demande d'ami.`);
      res.json({ status: 'ACCEPTED' });
    } else {
      await prisma.friendRequest.delete({ where: { id: requestId } });
      res.json({ status: 'REJECTED' });
    }
  } catch (e) {
    res.status(500).json({ error: 'Erreur réponse ami' });
  }
});

// MESSAGERIE PRIVÉE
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
    const msg = await prisma.message.create({
      data: { senderId: req.user.id, receiverId, content: content.trim() }
    });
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
app.post('/api/profile/cover', authMiddleware, upload.single('cover'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Image requise' });
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { coverImage: req.file.path },
    });
    res.json({ coverImage: user.coverImage });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/vitrines', authMiddleware, async (req, res) => {
  try {
    const vitrines = await prisma.vitrine.findMany({
      orderBy: { createdAt: 'desc' },
      include: { owner: { select: { id: true, name: true, phone: true } } },
    });
    res.json(vitrines);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/vitrines', authMiddleware, upload.single('logo'), async (req, res) => {
  try {
    const { name, category, city, country, whatsapp, description } = req.body;
    if (!name || !category || !city) return res.status(400).json({ error: 'Nom, catégorie et ville requis' });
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

app.post('/api/posts/:id/sponsor', authMiddleware, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const { operator, phone, days, amountFcfa } = req.body;
    if (!operator || !phone || !days) {
      return res.status(400).json({ error: 'Opérateur Mobile Money, numéro et durée requis.' });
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

app.listen(PORT, () => {
  console.log(`Serveur SAHELNET démarré sur http://localhost:${PORT}`);
});
