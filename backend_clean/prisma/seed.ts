import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create Super Admin
  const superAdminPassword = await bcrypt.hash('Admin123!', 12);
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@promoteur.com' },
    update: {},
    create: {
      name: 'Super Admin',
      email: 'admin@promoteur.com',
      passwordHash: superAdminPassword,
      role: 'SUPER_ADMIN',
      tenantId: null,
    },
  });
  console.log(`✅ Super Admin created: ${superAdmin.email}`);

  // Create demo tenant
  const tenant = await prisma.tenant.upsert({
    where: { ice: 'ICE-DEMO-001' },
    update: {},
    create: {
      companyName: 'Immobilière Al Atlas',
      ice: 'ICE-DEMO-001',
      phone: '+212 600 000 000',
      address: 'Casablanca, Maroc',
      email: 'contact@alatlas.com',
      subscriptionPlan: 'PRO',
      subscriptionStatus: 'ACTIVE',
    },
  });
  console.log(`✅ Demo tenant created: ${tenant.companyName}`);

  // Create tenant admin
  const tenantAdminPassword = await bcrypt.hash('Tenant123!', 12);
  const tenantAdmin = await prisma.user.upsert({
    where: { email: 'admin@alatlas.com' },
    update: {},
    create: {
      name: 'Ahmed Bennani',
      email: 'admin@alatlas.com',
      passwordHash: tenantAdminPassword,
      role: 'TENANT_ADMIN',
      tenantId: tenant.id,
    },
  });
  console.log(`✅ Tenant Admin created: ${tenantAdmin.email}`);

  // Create commercial user
  const commercialPassword = await bcrypt.hash('Commercial123!', 12);
  const commercial = await prisma.user.upsert({
    where: { email: 'commercial@alatlas.com' },
    update: {},
    create: {
      name: 'Fatima Zahra',
      email: 'commercial@alatlas.com',
      passwordHash: commercialPassword,
      role: 'COMMERCIAL',
      tenantId: tenant.id,
    },
  });
  console.log(`✅ Commercial created: ${commercial.email}`);

  // Create finance user
  const financePassword = await bcrypt.hash('Finance123!', 12);
  const finance = await prisma.user.upsert({
    where: { email: 'finance@alatlas.com' },
    update: {},
    create: {
      name: 'Youssef Alami',
      email: 'finance@alatlas.com',
      passwordHash: financePassword,
      role: 'FINANCE',
      tenantId: tenant.id,
    },
  });
  console.log(`✅ Finance created: ${finance.email}`);

  // Create demo project
  const project = await prisma.project.upsert({
    where: { id: 'demo-project-1' },
    update: {},
    create: {
      id: 'demo-project-1',
      tenantId: tenant.id,
      name: 'Résidence Les Jardins',
      description: 'Résidence de standing avec espaces verts',
      status: 'IN_PROGRESS',
      startDate: new Date('2025-01-15'),
    },
  });
  console.log(`✅ Demo project created: ${project.name}`);

  // Create demo apartments
  for (let floor = 1; floor <= 3; floor++) {
    for (let num = 1; num <= 4; num++) {
      const apartmentNum = `${floor}0${num}`;
      await prisma.apartment.upsert({
        where: { id: `demo-apt-${apartmentNum}` },
        update: {},
        create: {
          id: `demo-apt-${apartmentNum}`,
          tenantId: tenant.id,
          projectId: project.id,
          number: apartmentNum,
          floor: floor,
          surface: 60 + num * 10,
          price: 500000 + floor * 50000 + num * 25000,
          status: 'AVAILABLE',
        },
      });
    }
  }
  console.log(`✅ 12 demo apartments created`);

  // Create demo client
  const client = await prisma.client.upsert({
    where: { id: 'demo-client-1' },
    update: {},
    create: {
      id: 'demo-client-1',
      tenantId: tenant.id,
      name: 'Mohamed Tazi',
      cin: 'BK123456',
      phone: '+212 611 111 111',
      email: 'tazi@email.com',
      address: 'Casablanca, Maroc',
    },
  });
  console.log(`✅ Demo client created: ${client.name}`);

  console.log('\n🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
