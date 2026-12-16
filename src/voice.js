module.exports = function(app, prisma, auth, upload) {
  app.post('/api/messages/voice', auth, upload.single('audio'), async (req, res) => {
    try {
      const receiverId = parseInt(req.body.receiverId);
      if (!receiverId || !req.file) return res.status(400).json({ error: 'Destinataire et audio requis' });
      const msg = await prisma.message.create({
        data: { senderId: req.user.id, receiverId, content: '[VOICE]' + req.file.path }
      });
      res.json(msg);
    } catch (e) { res.status(500).json({ error: 'Erreur envoi note vocale' }); }
  });

  app.post('/api/messages/file', auth, upload.single('file'), async (req, res) => {
    try {
      const receiverId = parseInt(req.body.receiverId);
      if (!receiverId || !req.file) return res.status(400).json({ error: 'Destinataire et fichier requis' });
      const name = (req.file.originalname || 'Fichier').replace(/\|/g, '_');
      const isImg = (req.file.mimetype || '').startsWith('image/');
      const prefix = isImg ? '[IMG]' : '[FILE]' + name + '|';
      const msg = await prisma.message.create({
        data: { senderId: req.user.id, receiverId, content: prefix + req.file.path }
      });
      res.json(msg);
    } catch (e) { res.status(500).json({ error: 'Erreur envoi fichier' }); }
  });
};