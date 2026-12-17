module.exports = function(app, prisma, auth, upload) {
  const onlineMap = new Map();
  const supportTickets = [];
  const improvementIdeas = [];
  const referralClaims = new Set();

  app.use('/api', (req, res, next) => {
    const h = req.headers.authorization || '';
    if (h.startsWith('Bearer ')) {
      try {
        const p = JSON.parse(Buffer.from(h.slice(7).split('.')[1], 'base64').toString());
        if (p && p.id) onlineMap.set(Number(p.id), Date.now());
      } catch (e) {}
    }
    next();
  });

  app.post('/api/presence/ping', auth, (req, res) => {
    onlineMap.set(req.user.id, Date.now());
    res.json({ ok: true });
  });

  app.get('/api/presence/online', auth, async (req, res) => {
    try {
      onlineMap.set(req.user.id, Date.now());
      const now = Date.now(), ids = [];
      for (const [uid, ts] of onlineMap.entries()) {
        if (now - ts <= 90000 && uid !== req.user.id) ids.push(uid);
      }
      if (!ids.length) return res.json([]);
      const users = await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, avatar: true } });
      res.json(users.map(u => ({ ...u, isOnline: true })));
    } catch (e) { res.json([]); }
  });

  app.get('/api/groups/:id', auth, async (req, res) => {
    try {
      const group = await prisma.group.findUnique({
        where: { id: parseInt(req.params.id) },
        include: {
          members: { include: { user: { select: { id: true, name: true, avatar: true } } }, orderBy: { joinedAt: 'asc' } },
          posts: { orderBy: { createdAt: 'desc' }, include: { author: { select: { id: true, name: true, avatar: true } }, likes: true } }
        }
      });
      if (!group) return res.status(404).json({ error: 'Groupe introuvable' });
      res.json(group);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.put('/api/groups/:id', auth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const group = await prisma.group.findUnique({ where: { id }, include: { members: true } });
      if (!group) return res.status(404).json({ error: 'Groupe introuvable' });
      const isGrpAdmin = group.creatorId === req.user.id || group.members.some(m => m.userId === req.user.id && m.role === 'ADMIN');
      if (!isGrpAdmin) return res.status(403).json({ error: 'Réservé aux admins du groupe' });
      const { name, description, privacy, coverImage } = req.body;
      const updated = await prisma.group.update({
        where: { id },
        data: { ...(name ? { name: name.trim() } : {}), ...(description !== undefined ? { description } : {}), ...(privacy ? { privacy } : {}), ...(coverImage !== undefined ? { coverImage } : {}) }
      });
      res.json(updated);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/groups/:id/leave', auth, async (req, res) => {
    await prisma.groupMember.deleteMany({ where: { groupId: parseInt(req.params.id), userId: req.user.id } });
    res.json({ ok: true });
  });

  app.post('/api/groups/:id/members/:userId/role', auth, async (req, res) => {
    const groupId = parseInt(req.params.id), targetUserId = parseInt(req.params.userId);
    const group = await prisma.group.findUnique({ where: { id: groupId }, include: { members: true } });
    if (!group || (group.creatorId !== req.user.id && !group.members.some(m => m.userId === req.user.id && m.role === 'ADMIN'))) return res.status(403).json({ error: 'Non autorisé' });
    if (req.body.remove) await prisma.groupMember.deleteMany({ where: { groupId, userId: targetUserId } });
    else await prisma.groupMember.updateMany({ where: { groupId, userId: targetUserId }, data: { role: req.body.role || 'MEMBER' } });
    res.json({ ok: true });
  });

  app.delete('/api/groups/:id', auth, async (req, res) => {
    const id = parseInt(req.params.id);
    const group = await prisma.group.findUnique({ where: { id } });
    if (!group || group.creatorId !== req.user.id) return res.status(403).json({ error: 'Seul le créateur peut supprimer' });
    await prisma.post.deleteMany({ where: { groupId: id } });
    await prisma.groupMember.deleteMany({ where: { groupId: id } });
    await prisma.group.delete({ where: { id } });
    res.json({ ok: true });
  });

  app.get('/api/support/tickets', auth, async (req, res) => {
    const isAdmin = req.user.id === 1;
    res.json({ tickets: isAdmin ? supportTickets : supportTickets.filter(t => t.userId === req.user.id), isAdmin });
  });

  app.post('/api/support/tickets', auth, async (req, res) => {
    const { category, subject, message, smsRef, amountFcfa } = req.body;
    if (!message || !message.trim()) return res.status(400).json({ error: 'Message requis' });
    const u = await prisma.user.findUnique({ where: { id: req.user.id }, select: { name: true } });
    const ticket = { id: 'SUP-' + Date.now().toString().slice(-6), userId: req.user.id, userName: u ? u.name : 'Membre', category, subject: subject || 'Support SAHELNET', message: message.trim(), smsRef: (smsRef || '').trim(), amountFcfa: Number(amountFcfa) || 0, status: 'OUVERT', createdAt: new Date().toISOString() };
    supportTickets.unshift(ticket);
    if (req.user.id !== 1) {
      try { await prisma.notification.create({ data: { userId: 1, actorId: req.user.id, type: 'SUPPORT', message: `[Support ${ticket.id}] ${ticket.userName}: ${ticket.subject}` } }); } catch (e) {}
    }
    res.json({ ok: true, ticket });
  });

  app.post('/api/support/tickets/:id/resolve', auth, (req, res) => {
    const t = supportTickets.find(x => x.id === req.params.id);
    if (!t) return res.status(404).json({ error: 'Introuvable' });
    t.status = 'RESOLU';
    res.json({ ok: true });
  });

  app.get('/api/referrals/me', auth, async (req, res) => {
    const u = await prisma.user.findUnique({ where: { id: req.user.id }, select: { earningsFcfa: true } });
    res.json({ code: 'SAHEL-' + req.user.id, bonusPerReferral: 250, earningsFcfa: u ? u.earningsFcfa : 0, ideas: improvementIdeas.slice(0, 15) });
  });

  app.post('/api/referrals/claim', auth, async (req, res) => {
    const m = String(req.body.code || '').trim().toUpperCase().match(/SAHEL-(\d+)/);
    if (!m) return res.status(400).json({ error: 'Code invalide (ex: SAHEL-1)' });
    const sponsorId = parseInt(m[1]);
    if (sponsorId === req.user.id) return res.status(400).json({ error: 'Auto-parrainage interdit' });
    if (referralClaims.has(req.user.id)) return res.status(400).json({ error: 'Déjà validé' });
    const sponsor = await prisma.user.findUnique({ where: { id: sponsorId } });
    if (!sponsor) return res.status(404).json({ error: 'Parrain introuvable' });
    referralClaims.add(req.user.id);
    await prisma.user.update({ where: { id: sponsorId }, data: { earningsFcfa: { increment: 250 } } });
    await prisma.user.update({ where: { id: req.user.id }, data: { earningsFcfa: { increment: 100 } } });
    res.json({ ok: true, message: 'Code validé ! +250 FCFA pour votre parrain et +100 FCFA offerts pour vous.' });
  });

  app.post('/api/ideas', auth, async (req, res) => {
    if (!req.body.description || !req.body.description.trim()) return res.status(400).json({ error: 'Suggestion vide' });
    const u = await prisma.user.findUnique({ where: { id: req.user.id }, select: { name: true } });
    improvementIdeas.unshift({ id: Date.now(), author: u ? u.name : 'Membre', description: req.body.description.trim(), createdAt: new Date().toISOString() });
    res.json({ ok: true });
  });
  app.get('/api/pages/:id', auth, async (req, res) => {
    try {
      const page = await prisma.page.findUnique({
        where: { id: parseInt(req.params.id) },
        include: { owner: { select: { id: true, name: true, avatar: true } }, followers: true }
      });
      if (!page) return res.status(404).json({ error: 'Vitrine introuvable' });
      const posts = await prisma.post.findMany({
        where: { authorId: page.ownerId, category: 'PAGE_' + page.id },
        orderBy: { createdAt: 'desc' },
        include: { author: { select: { id: true, name: true, avatar: true } }, likes: true }
      });
      res.json({ ...page, posts });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.put('/api/pages/:id', auth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const page = await prisma.page.findUnique({ where: { id } });
      if (!page || page.ownerId !== req.user.id) return res.status(403).json({ error: 'Réservé au propriétaire' });
      const { name, category, description, coverImage, avatar, phone } = req.body;
      const updated = await prisma.page.update({
        where: { id },
        data: {
          ...(name ? { name: name.trim() } : {}),
          ...(category !== undefined ? { category } : {}),
          ...(description !== undefined ? { description } : {}),
          ...(coverImage !== undefined ? { coverImage } : {}),
          ...(avatar !== undefined ? { avatar } : {}),
          ...(phone !== undefined ? { phone } : {})
        }
      });
      res.json(updated);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });
  app.get('/api/vitrines/:id', auth, async (req, res) => {
    try {
      const vit = await prisma.vitrine.findUnique({
        where: { id: parseInt(req.params.id) },
        include: {
          owner: { select: { id: true, name: true, avatar: true } },
          posts: { orderBy: { createdAt: 'desc' }, include: { author: { select: { id: true, name: true, avatar: true } }, likes: true } }
        }
      });
      if (!vit) return res.status(404).json({ error: 'Vitrine introuvable' });
      res.json(vit);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.put('/api/vitrines/:id', auth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const vit = await prisma.vitrine.findUnique({ where: { id } });
      if (!vit || vit.ownerId !== req.user.id) return res.status(403).json({ error: 'Réservé au propriétaire' });
      const { name, category, city, whatsapp, description, coverImage, logo } = req.body;
      const updated = await prisma.vitrine.update({
        where: { id },
        data: {
          ...(name ? { name: name.trim() } : {}),
          ...(category !== undefined ? { category } : {}),
          ...(city !== undefined ? { city } : {}),
          ...(whatsapp !== undefined ? { whatsapp } : {}),
          ...(description !== undefined ? { description } : {}),
          ...(coverImage !== undefined ? { coverImage } : {}),
          ...(logo !== undefined ? { logo } : {})
        }
      });
      res.json(updated);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });
};