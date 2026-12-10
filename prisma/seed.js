require("dotenv").config();
const bcrypt = require("bcryptjs");
const prisma = require("../src/db");
(async () => {
  const phone = "+22670000000";
  const passwordHash = await bcrypt.hash("SahelNetDemo2026!", 12);
  const user = await prisma.user.upsert({
    where: { phone },
    update: {},
    create: { phone, passwordHash, name: "Membre Démo", country: "Burkina Faso", role: "ADMIN" }
  });
  const count = await prisma.post.count();
  if (!count) await prisma.post.create({ data: { authorId: user.id, content: "Bienvenue sur SAHELNET ! Un espace de partage et de dialogue pour le Burkina Faso, le Mali et le Niger." } });
  console.log("Compte de démonstration prêt : +22670000000 / SahelNetDemo2026!");
  await prisma.$disconnect();
})().catch(async e => { console.error(e); await prisma.$disconnect(); process.exit(1); });