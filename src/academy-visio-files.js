const fs = require('fs');
const path = require('path');

module.exports = function(app, prisma, auth, upload, cloudinary) {
  const dataDir = path.join(__dirname, '../uploads');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'academy_visio_store.json');

  function readStore() {
    try {
      if (fs.existsSync(dbPath)) return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    } catch (e) {}
    return { courses: [], rooms: [] };
  }
  function writeStore(data) {
    try { fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8'); } catch (e) {}
  }

  // Upload direct signature (tous fichiers & vidéos lourdes)
  app.get('/api/upload/raw-signature', auth, (req, res) => {
    try {
      const timestamp = Math.round(Date.now() / 1000);
      const signature = cloudinary.utils.api_sign_request(
        { timestamp, folder: 'sahelnet_files' },
        process.env.CLOUDINARY_API_SECRET
      );
      res.json({
        timestamp,
        signature,
        cloudName: process.env.CLOUDINARY_CLOUD_NAME,
        apiKey: process.env.CLOUDINARY_API_KEY
      });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // Recherche rapide de membres (optimisée pour millions d'utilisateurs)
  app.get('/api/members/search', auth, async (req, res) => {
    try {
      const q = String(req.query.q || '').trim();
      const users = await prisma.user.findMany({
        where: q ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { phone: { contains: q } }
          ]
        } : {},
        select: { id: true, name: true, avatar: true, country: true, phone: true },
        take: 25,
        orderBy: { id: 'desc' }
      });
      res.json(users);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // FORMATIONS EN LIGNE (COURS, MEMBRES INTÉGRÉS, FICHIERS TOUTES TAILLES)
  app.get('/api/academy/courses', auth, (req, res) => {
    const store = readStore();
    const uid = req.user.id;
    const visible = store.courses.filter(c => c.isPublic || c.ownerId === uid || (Array.isArray(c.memberIds) && c.memberIds.includes(uid)));
    res.json(visible);
  });

  app.post('/api/academy/courses', auth, async (req, res) => {
    try {
      const { title, description, category, isPublic } = req.body;
      if (!title || !title.trim()) return res.status(400).json({ error: 'Titre requis' });
      const me = await prisma.user.findUnique({ where: { id: req.user.id }, select: { id: true, name: true, avatar: true } });
      const store = readStore();
      const course = {
        id: 'crs_' + Date.now(),
        title: title.trim(),
        description: (description || '').trim(),
        category: category || 'Formation Professionnelle',
        isPublic: !!isPublic,
        ownerId: req.user.id,
        ownerName: me ? me.name : 'Formateur AES',
        memberIds: [req.user.id],
        members: me ? [{ id: me.id, name: me.name, avatar: me.avatar }] : [],
        resources: [],
        messages: [],
        createdAt: new Date().toISOString()
      };
      store.courses.unshift(course);
      writeStore(store);
      res.json(course);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/academy/courses/:id/members', auth, async (req, res) => {
    try {
      const store = readStore();
      const c = store.courses.find(x => x.id === req.params.id);
      if (!c) return res.status(404).json({ error: 'Formation introuvable' });
      if (c.ownerId !== req.user.id) return res.status(403).json({ error: 'Réservé au formateur' });
      const targetId = parseInt(req.body.userId);
      const u = await prisma.user.findUnique({ where: { id: targetId }, select: { id: true, name: true, avatar: true, country: true } });
      if (!u) return res.status(404).json({ error: 'Membre introuvable' });
      if (!c.memberIds.includes(u.id)) {
        c.memberIds.push(u.id);
        c.members.push(u);
        writeStore(store);
      }
      res.json(c);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.delete('/api/academy/courses/:id/members/:uid', auth, (req, res) => {
    const store = readStore();
    const c = store.courses.find(x => x.id === req.params.id);
    if (!c || c.ownerId !== req.user.id) return res.status(403).json({ error: 'Non autorisé' });
    const tid = parseInt(req.params.uid);
    if (tid === c.ownerId) return res.status(400).json({ error: 'Impossible de retirer le formateur' });
    c.memberIds = c.memberIds.filter(id => id !== tid);
    c.members = c.members.filter(m => m.id !== tid);
    writeStore(store);
    res.json(c);
  });

  app.post('/api/academy/courses/:id/resources', auth, (req, res) => {
    const store = readStore();
    const c = store.courses.find(x => x.id === req.params.id);
    if (!c) return res.status(404).json({ error: 'Formation introuvable' });
    if (!c.memberIds.includes(req.user.id) && c.ownerId !== req.user.id) return res.status(403).json({ error: 'Accès refusé' });
    const { title, fileUrl, fileName, fileSize, fileType } = req.body;
    if (!fileUrl && !title) return res.status(400).json({ error: 'Contenu requis' });
    c.resources.unshift({
      id: 'res_' + Date.now(),
      title: title || fileName || 'Support de cours',
      fileUrl: fileUrl || '',
      fileName: fileName || '',
      fileSize: fileSize || '',
      fileType: fileType || 'FILE',
      authorId: req.user.id,
      createdAt: new Date().toISOString()
    });
    writeStore(store);
    res.json(c);
  });

  app.post('/api/academy/courses/:id/chat', auth, async (req, res) => {
    const store = readStore();
    const c = store.courses.find(x => x.id === req.params.id);
    if (!c) return res.status(404).json({ error: 'Formation introuvable' });
    const me = await prisma.user.findUnique({ where: { id: req.user.id }, select: { name: true } });
    c.messages.push({
      id: 'm_' + Date.now(),
      senderId: req.user.id,
      senderName: me ? me.name : 'Membre',
      text: String(req.body.text || ''),
      fileUrl: req.body.fileUrl || '',
      fileName: req.body.fileName || '',
      fileSize: req.body.fileSize || '',
      createdAt: new Date().toISOString()
    });
    if (c.messages.length > 500) c.messages = c.messages.slice(-500);
    writeStore(store);
    res.json(c);
  });

  // VISIO-CONFÉRENCES HAUTE CAPACITÉ (MILLIERS DE PARTICIPANTS + LIENS D'INVITATION)
  app.get('/api/visio/rooms', auth, (req, res) => {
    const store = readStore();
    res.json(store.rooms);
  });

  app.post('/api/visio/rooms', auth, async (req, res) => {
    try {
      const { title, description, maxParticipants, isRecorded } = req.body;
      if (!title || !title.trim()) return res.status(400).json({ error: 'Titre de conférence requis' });
      const me = await prisma.user.findUnique({ where: { id: req.user.id }, select: { name: true } });
      const slug = 'SAHELNET-CONF-' + Math.random().toString(36).substring(2, 8).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
      const store = readStore();
      const room = {
        id: 'vis_' + Date.now(),
        slug,
        title: title.trim(),
        description: (description || 'Conférence en direct haute capacité SAHELNET AES').trim(),
        hostId: req.user.id,
        hostName: me ? me.name : 'Organisateur AES',
        maxParticipants: parseInt(maxParticipants) || 5000,
        isRecorded: !!isRecorded,
        createdAt: new Date().toISOString()
      };
      store.rooms.unshift(room);
      writeStore(store);
      res.json(room);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.delete('/api/visio/rooms/:id', auth, (req, res) => {
    const store = readStore();
    const idx = store.rooms.findIndex(r => r.id === req.params.id && r.hostId === req.user.id);
    if (idx === -1) return res.status(403).json({ error: 'Non autorisé' });
    store.rooms.splice(idx, 1);
    writeStore(store);
    res.json({ ok: true });
  });

  // UPLOAD DIRECT SERVEUR POUR DOCUMENTS (PDF, ZIP, WORD, EXCEL, APK) SANS BLOCAGE CLOUDINARY
  const multer = require('multer');
  const rawFilesDir = path.join(__dirname, '../public/uploads/files');
  if (!fs.existsSync(rawFilesDir)) fs.mkdirSync(rawFilesDir, { recursive: true });
  const diskStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, rawFilesDir),
    filename: (req, file, cb) => {
      const safeName = Date.now() + '_' + file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      cb(null, safeName);
    }
  });
  const docUpload = multer({ storage: diskStorage, limits: { fileSize: 250 * 1024 * 1024 } });

  app.post('/api/files/direct-upload', auth, docUpload.single('file'), (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: 'Fichier manquant' });
      const fileUrl = '/uploads/files/' + req.file.filename;
      res.json({
        url: fileUrl,
        name: req.file.originalname,
        size: req.file.size
      });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // PROXY SIGNE POUR DEBLOQUER LES ANCIENS PDF CLOUDINARY (401 ACL)
  app.get('/api/files/cloudinary-proxy', (req, res) => {
    try {
      const rawUrl = String(req.query.url || '');
      const m = rawUrl.match(/\/upload\/(?:v\d+\/)?(.+)\.([a-zA-Z0-9]+)$/);
      if (!m) return res.redirect(rawUrl);
      const signedUrl = cloudinary.utils.private_download_url(m[1], m[2], {
        resource_type: rawUrl.includes('/raw/') ? 'raw' : 'image',
        type: 'upload',
        expires_at: Math.floor(Date.now() / 1000) + 3600
      });
      res.redirect(signedUrl);
    } catch (e) {
      res.status(400).send('Lien invalide');
    }
  });
};