module.exports = function(app, prisma, auth) {
  const isAdmin = (req, res, next) => {
    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase();
    if (req.user.id === 1 || (adminEmail && req.user.email && req.user.email.toLowerCase() === adminEmail)) {
      return next();
    }
    return res.status(403).json({ error: 'Acces reserve a l administrateur SAHELNET' });
  };

  app.get('/api/admin/stats', auth, isAdmin, async (req, res) => {
    try {
      const [usersCount, postsCount, storiesCount, payments] = await Promise.all([
        prisma.user.count(),
        prisma.post.count(),
        prisma.story.count({ where: { expiresAt: { gt: new Date() } } }),
        prisma.mobilePayment.findMany({ orderBy: { createdAt: 'desc' }, take: 20 })
      ]);
      const totalFcfa = payments.filter(p => p.status === 'CONFIRMED').reduce((s, p) => s + p.amountFcfa, 0);
      const recentUsers = await prisma.user.findMany({
        select: { id: true, name: true, email: true, location: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 15
      });
      res.json({ usersCount, postsCount, storiesCount, totalFcfa, payments, recentUsers });
    } catch (e) {
      res.status(500).json({ error: 'Erreur chargement statistiques admin' });
    }
  });

  app.post('/api/admin/payments/:id/confirm', auth, isAdmin, async (req, res) => {
    try {
      const tx = await prisma.mobilePayment.update({
        where: { id: parseInt(req.params.id) },
        data: { status: 'CONFIRMED' }
      });
      if (tx.purpose === 'SPONSOR') {
        await prisma.post.update({ where: { id: tx.targetId }, data: { isSponsored: true } });
      } else if (tx.purpose === 'TIP') {
        await prisma.user.update({ where: { id: tx.targetId }, data: { earningsFcfa: { increment: tx.amountFcfa } } });
      }
      res.json({ ok: true });
    } catch (e) {
      res.status(500).json({ error: 'Erreur validation paiement' });
    }
  });

  app.delete('/api/admin/posts/:id', auth, isAdmin, async (req, res) => {
    try {
      await prisma.post.delete({ where: { id: parseInt(req.params.id) } });
      res.json({ ok: true });
    } catch (e) {
      res.status(500).json({ error: 'Erreur suppression publication' });
    }
  });
};