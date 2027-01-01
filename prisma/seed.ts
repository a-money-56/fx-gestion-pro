import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Début du seeding...');

  // 🔐 Hash du mot de passe admin
const hashedPassword = await bcrypt.hash('Tresor.0207', 12);

  // 🏢 Créer l'entreprise par défaut (multi-tenant)
  const entreprise = await prisma.entreprise.upsert({
    where: { id: 'default-enterprise-id' },
    update: {},
    create: {
      id: 'default-enterprise-id',
      nom: 'Pole General SARL',
      email: 'polegeneralsarl@gmail.com',
      telephone: '+237656653038',
      adresse: 'Douala, CAMEROUN',
    },
  });
  console.log(`✅ Entreprise : ${entreprise.nom}`);

  // 👑 Créer le super-admin owner
  const admin = await prisma.utilisateur.upsert({
where: { email: 'polegeneralsarl@gmail.com' },
    update: {
      role: 'super_admin',
      isOwner: true,
      estActif: true,
      passwordHash: hashedPassword,
      nomComplet: 'Moni Tresor',
    },
    create: {
email: 'polegeneralsarl@gmail.com',
      nomComplet: 'Moni Tresor',
      passwordHash: hashedPassword,
      role: 'super_admin',
      poste: 'Directeur Général',
      isOwner: true,
      estActif: true,
      entrepriseId: entreprise.id,
      permissions: '["*"]',
      statutAbonnement: 'actif',
    },
  });
  console.log(`✅ Admin Owner : ${admin.email}`);

  console.log('🎉 Seed terminé avec succès !');
}

main()
  .catch((e) => {
    console.error('❌ Erreur seed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());