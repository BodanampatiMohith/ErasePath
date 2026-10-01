import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const organization = await prisma.organization.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, name: 'Demo Org' },
  });
  const demoUsers = [
    ['admin@demo.test', 'ADMIN'],
    ['operator@demo.test', 'OPERATOR'],
    ['auditor@demo.test', 'AUDITOR'],
  ] as const;

  for (const [email, role] of demoUsers) {
    const passwordHash = await bcrypt.hash('DemoPass#12345', 12);
    await prisma.user.upsert({
      where: { organizationId_email: { organizationId: organization.id, email } },
      update: {},
      create: { organizationId: organization.id, email, passwordHash, role },
    });
  }
  console.log('Seeded demo organization and users. Development password: DemoPass#12345');
}

main().finally(async () => prisma.$disconnect());