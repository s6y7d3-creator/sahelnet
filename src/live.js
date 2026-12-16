module.exports = function(app, prisma, auth, upload) {
  const activeLives = new Map();

  app.get('/api/lives', auth, (req, res) => {
    const now = Date.now();
    const list = [];
    for (const [id, live] of activeLives.entries()) {
      if (now - live.updatedAt > 45000) {
        activeLives.delete(id);
      } else {
        list.push({
          id: live.id,
          title: live.title,
          host: live.host,
          viewers: live.viewers.size,
          startedAt: live.startedAt
        });
      }
    }
    res.json(list);
  });

  app.post('/api/lives/start', auth, (req, res) => {
    const id = 'live_' + req.user.id + '_' + Date.now();
    activeLives.set(id, {
      id,
      title: (req.body.title || 'Direct sur SAHELNET AES').trim(),
      host: { id: req.user.id, name: req.user.name, avatar: req.user.avatar },
      frame: null,
      comments: [],
      viewers: new Set([req.user.id]),
      startedAt: Date.now(),
      updatedAt: Date.now()
    });
    res.json({ id });
  });

  app.post('/api/lives/:id/frame', auth, (req, res) => {
    const live = activeLives.get(req.params.id);
    if (!live || live.host.id !== req.user.id) return res.status(404).json({ error: 'Live termine' });
    if (req.body.frame) live.frame = req.body.frame;
    live.updatedAt = Date.now();
    res.json({ viewers: live.viewers.size, comments: live.comments.slice(-25) });
  });

  app.get('/api/lives/:id/stream', auth, (req, res) => {
    const live = activeLives.get(req.params.id);
    if (!live) return res.status(404).json({ ended: true });
    live.viewers.add(req.user.id);
    res.json({
      id: live.id,
      title: live.title,
      host: live.host,
      frame: live.frame,
      viewers: live.viewers.size,
      comments: live.comments.slice(-25)
    });
  });

  app.post('/api/lives/:id/comment', auth, (req, res) => {
    const live = activeLives.get(req.params.id);
    if (!live) return res.status(404).json({ error: 'Live termine' });
    const text = (req.body.text || '').trim();
    if (text) {
      live.comments.push({ id: Date.now(), user: req.user.name, text });
      if (live.comments.length > 60) live.comments.shift();
    }
    res.json({ ok: true });
  });

  app.post('/api/lives/:id/stop', auth, upload.single('replay'), async (req, res) => {
    const live = activeLives.get(req.params.id);
    const title = live ? live.title : 'Rediffusion Direct AES';
    activeLives.delete(req.params.id);
    try {
      if (req.file) {
        await prisma.post.create({
          data: {
            authorId: req.user.id,
            content: '🔴 REDIFFUSION LIVE : ' + title,
            mediaUrl: req.file.path,
            mediaType: 'VIDEO',
            category: 'VIDEO'
          }
        });
      }
    } catch (e) {}
    res.json({ ok: true });
  });

  app.put('/api/profile/details', auth, async (req, res) => {
    try {
      const { name, bio, city, work, education, location } = req.body;
      const data = {};
      if (name && name.trim()) data.name = name.trim();
      if (bio !== undefined) data.bio = bio.trim();
      if (city !== undefined) data.city = city.trim();
      if (work !== undefined) data.work = work.trim();
      if (education !== undefined) data.education = education.trim();
      if (location !== undefined) data.location = location.trim();
      const u = await prisma.user.update({ where: { id: req.user.id }, data });
      res.json(u);
    } catch (e) {
      res.status(500).json({ error: 'Erreur mise a jour profil' });
    }
  });
};