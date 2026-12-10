const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const { PrismaClient } = require('@prisma/client');
const path = require('path');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'sahelnet_secret_key_change_me';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => ({
    folder: 'sahelnet_uploads',
    resource_type: file.mimetype.startsWith('video/') ? 'video' : 'image',
  }),
});
const upload = multer({ storage });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'Token manquant' });
  try {
    req.user = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token invalide' });
  }
}

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Champs requis' });
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(400).json({ error: 'Email déjà utilisé' });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: { name, email, password: hashedPassword } });
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, bio: user.bio, avatar: user.avatar, location: user.location } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ error: 'Identifiants invalides' });
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, bio: user.bio, avatar: user.avatar, location: user.location } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/users/me', authMiddleware, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: { id: true, name: true, email: true, bio: true, avatar: true, location: true, createdAt: true } });
  res.json(user);
});

app.put('/api/users/me', authMiddleware, upload.single('avatar'), async (req, res) => {
  try {
    const { name, bio, location } = req.body;
    const data = {};
    if (name) data.name = name;
    if (bio !== undefined) data.bio = bio;
    if (location !== undefined) data.location = location;
    if (req.file) data.avatar = req.file.path;
    const user = await prisma.user.update({ where: { id: req.user.id }, data, select: { id: true, name: true, email: true, bio: true, avatar: true, location: true } });
    res.json(user);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/users/:id', authMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: parseInt(req.params.id) },
      select: {
        id: true, name: true, bio: true, avatar: true, location: true, createdAt: true,
        posts: { orderBy: { createdAt: 'desc' }, include: { author: { select: { id: true, name: true, avatar: true } }, media: true, likes: true, comments: { include: { author: { select: { id: true, name: true, avatar: true } } } } } },
      },
    });
    if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
    res.json(user);
  } catch (err) { res.status(500).json({ error: err.message }); }
});
app.get('/api/posts', authMiddleware, async (req, res) => {
  try {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: 'desc' },
      include: { author: { select: { id: true, name: true, avatar: true } }, media: true, likes: true, comments: { orderBy: { createdAt: 'asc' }, include: { author: { select: { id: true, name: true, avatar: true } } } } },
    });
    res.json(posts);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/posts', authMiddleware, upload.array('media', 10), async (req, res) => {
  try {
    const { content } = req.body;
    const files = req.files || [];
    if (!content && files.length === 0) return res.status(400).json({ error: 'Contenu ou média requis' });
    const post = await prisma.post.create({
      data: {
        content: content || '',
        authorId: req.user.id,
        media: { create: files.map((f) => ({ url: f.path, type: f.mimetype.startsWith('video/') ? 'video' : 'image' })) },
      },
      include: { author: { select: { id: true, name: true, avatar: true } }, media: true, likes: true, comments: true },
    });
    res.json(post);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/posts/:id/like', authMiddleware, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const existing = await prisma.like.findFirst({ where: { postId, userId: req.user.id } });
    if (existing) { await prisma.like.delete({ where: { id: existing.id } }); return res.json({ liked: false }); }
    await prisma.like.create({ data: { postId, userId: req.user.id } });
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (post && post.authorId !== req.user.id) {
      const sender = await prisma.user.findUnique({ where: { id: req.user.id } });
      await prisma.notification.create({ data: { userId: post.authorId, type: 'like', message: `${sender.name} a aimé votre publication.`, linkId: postId } });
    }
    res.json({ liked: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/posts/:id/comments', authMiddleware, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'Commentaire vide' });
    const comment = await prisma.comment.create({ data: { content, postId, authorId: req.user.id }, include: { author: { select: { id: true, name: true, avatar: true } } } });
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (post && post.authorId !== req.user.id) {
      await prisma.notification.create({ data: { userId: post.authorId, type: 'comment', message: `${comment.author.name} a commenté votre publication.`, linkId: postId } });
    }
    res.json(comment);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/friends/suggestions', authMiddleware, async (req, res) => {
  res.json(await prisma.user.findMany({ where: { id: { not: req.user.id } }, select: { id: true, name: true, avatar: true, location: true }, take: 20 }));
});

app.get('/api/friends', authMiddleware, async (req, res) => {
  res.json(await prisma.friendship.findMany({
    where: { OR: [{ requesterId: req.user.id }, { addresseeId: req.user.id }] },
    include: { requester: { select: { id: true, name: true, avatar: true, location: true } }, addressee: { select: { id: true, name: true, avatar: true, location: true } } },
  }));
});

app.post('/api/friends/request/:id', authMiddleware, async (req, res) => {
  try {
    const addresseeId = parseInt(req.params.id);
    if (addresseeId === req.user.id) return res.status(400).json({ error: 'Action impossible' });
    const existing = await prisma.friendship.findFirst({ where: { OR: [{ requesterId: req.user.id, addresseeId }, { requesterId: addresseeId, addresseeId: req.user.id }] } });
    if (existing) return res.status(400).json({ error: 'Demande déjà existante' });
    const friendship = await prisma.friendship.create({ data: { requesterId: req.user.id, addresseeId, status: 'PENDING' } });
    const sender = await prisma.user.findUnique({ where: { id: req.user.id } });
    await prisma.notification.create({ data: { userId: addresseeId, type: 'friend_request', message: `${sender.name} vous a envoyé une demande d'ami.`, linkId: req.user.id } });
    res.json(friendship);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/friends/respond/:id', authMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const friendship = await prisma.friendship.findUnique({ where: { id } });
    if (!friendship || friendship.addresseeId !== req.user.id) return res.status(403).json({ error: 'Non autorisé' });
    if (req.body.action === 'ACCEPT') {
      const updated = await prisma.friendship.update({ where: { id }, data: { status: 'ACCEPTED' } });
      const accepter = await prisma.user.findUnique({ where: { id: req.user.id } });
      await prisma.notification.create({ data: { userId: friendship.requesterId, type: 'friend_accept', message: `${accepter.name} a accepté votre demande d'ami.`, linkId: req.user.id } });
      return res.json(updated);
    }
    await prisma.friendship.delete({ where: { id } });
    res.json({ deleted: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/messages/unread-count', authMiddleware, async (req, res) => {
  res.json({ count: await prisma.message.count({ where: { receiverId: req.user.id, read: false } }) });
});

app.get('/api/messages/:friendId', authMiddleware, async (req, res) => {
  const friendId = parseInt(req.params.friendId);
  await prisma.message.updateMany({ where: { senderId: friendId, receiverId: req.user.id, read: false }, data: { read: true } });
  res.json(await prisma.message.findMany({ where: { OR: [{ senderId: req.user.id, receiverId: friendId }, { senderId: friendId, receiverId: req.user.id }] }, orderBy: { createdAt: 'asc' } }));
});

app.post('/api/messages/:friendId', authMiddleware, async (req, res) => {
  try {
    if (!req.body.content) return res.status(400).json({ error: 'Message vide' });
    res.json(await prisma.message.create({ data: { senderId: req.user.id, receiverId: parseInt(req.params.friendId), content: req.body.content } }));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/notifications', authMiddleware, async (req, res) => {
  res.json(await prisma.notification.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, take: 30 }));
});

app.post('/api/notifications/read-all', authMiddleware, async (req, res) => {
  await prisma.notification.updateMany({ where: { userId: req.user.id, read: false }, data: { read: true } });
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`Serveur SAHELNET démarré sur http://localhost:${PORT}`));
