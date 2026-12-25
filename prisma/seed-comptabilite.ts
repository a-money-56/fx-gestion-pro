import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const comptesInitiaux = [
  // CLASSE 4 - TIERS
  { numero: '401000', libelle: 'Fournisseurs', classe: 4, type: 'passif' },
  { numero: '411000', libelle: 'Clients', classe: 4, type: 'actif' },
  { numero: '421000', libelle: 'Personnel - Rémunérations dues', classe: 4, type: 'passif' },
  { numero: '441000', libelle: 'État - Impôts et taxes', classe: 4, type: 'passif' },
  { numero: '442000', libelle: 'État - TVA facturée', classe: 4, type: 'passif' },
  { numero: '445000', libelle: 'État - TVA récupérable', classe: 4, type: 'actif' },
  { numero: '467000', libelle: 'Autres débiteurs/créditeurs', classe: 4, type: 'actif' },
  
  // CLASSE 5 - TRÉSORERIE
  { numero: '521000', libelle: 'Banque', classe: 5, type: 'actif' },
  { numero: '571000', libelle: 'Caisse', classe: 5, type: 'actif' },
  
  // CLASSE 6 - CHARGES
  { numero: '601000', libelle: 'Achats de marchandises', classe: 6, type: 'charge' },
  { numero: '607000', libelle: 'Services extérieurs', classe: 6, type: 'charge' },
  { numero: '613000', libelle: 'Loyers et charges locatives', classe: 6, type: 'charge' },
  { numero: '614000', libelle: 'Électricité, eau, gaz', classe: 6, type: 'charge' },
  { numero: '626000', libelle: 'Frais de télécommunications', classe: 6, type: 'charge' },
  { numero: '641000', libelle: 'Rémunérations du personnel', classe: 6, type: 'charge' },
  { numero: '681000', libelle: 'Dotations aux amortissements', classe: 6, type: 'charge' },
  
  // CLASSE 7 - PRODUITS
  { numero: '701000', libelle: 'Ventes de produits finis', classe: 7, type: 'produit' },
  { numero: '706000', libelle: 'Prestations de services', classe: 7, type: 'produit' },
  { numero: '707000', libelle: 'Ventes de marchandises', classe: 7, type: 'produit' },
];

async function main() {
  console.log('🌱 Seed du plan comptable en cours...');
  
  for (const compte of comptesInitiaux) {
    await prisma.compte.upsert({
      where: { numero: compte.numero },
      update: {},
      create: compte,
    });
  }
  
  console.log('✅ Plan comptable initialisé avec', comptesInitiaux.length, 'comptes');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });