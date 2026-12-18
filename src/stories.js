module.exports = function(app, prisma, auth, upload) {
  app.get('/api/stories', auth, async (req, res) => {
    try {
      const list = await prisma.story.findMany({ where: { expiresAt: { gt: new Date() } }, include: { user: { select: { id: true, name: true, avatar: true } } }, orderBy: { createdAt: 'asc' } });
      const g = {  app.delete('/api/stories/:id', auth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const st = await prisma.story.findUnique({ where: { id } });
      if (!st || st.userId !== req.user.id) return res.status(403).json({ error: 'Non autorisé' });
      await prisma.story.delete({ where: { id } });
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ error: 'Erreur suppression' }); }
  });
};
      for (const s of list) { if (!g[s.userId]) g[s.userId] = { user: s.user, items: []   app.delete('/api/stories/:id', auth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const st = await prisma.story.findUnique({ where: { id } });
      if (!st || st.userId !== req.user.id) return res.status(403).json({ error: 'Non autorisé' });
      await prisma.story.delete({ where: { id } });
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ error: 'Erreur suppression' }); }
  });
}; g[s.userId].items.push(s); }
      res.json(Object.values(g));
    } catch (e) { res.status(500).json({ error: 'Erreur stories' }); }
  });
  app.post('/api/stories', auth, upload.single('media'), async (req, res) => {
    try {
      const { text, bgColor } = req.body;
      const mediaUrl = req.file ? req.file.path : null;
      const mediaType = req.file ? (req.file.mimetype && req.file.mimetype.startsWith('video') ? 'VIDEO' : 'IMAGE') : 'TEXT';
      if (!mediaUrl && !(text && text.trim())) return res.status(400).json({ error: 'Contenu requis' });
      const story = await prisma.story.create({ data: { userId: req.user.id, text: text ? text.trim() : null, mediaUrl, mediaType, bgColor: bgColor || 'linear-gradient(135deg,#16a34a,#15803d)', expiresAt: new Date(Date.now() + 86400000) } });
      res.json(story);
    } catch (e) { res.status(500).json({ error: 'Erreur publication story' }); }
  });
  app.post('/api/stories/:id/view', auth, async (req, res) => {
    try { await prisma.story.update({ where: { id: parseInt(req.params.id) }, data: { viewsCount: { increment: 1 } } }); res.json({ ok: true }); } catch (e) { res.json({ ok: false }); }
  });
  app.delete('/api/stories/:id', auth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const st = await prisma.story.findUnique({ where: { id } });
      if (!st || st.userId !== req.user.id) return res.status(403).json({ error: 'Non autorisé' });
      await prisma.story.delete({ where: { id } });
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ error: 'Erreur suppression' }); }
  });
};