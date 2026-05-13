import bcrypt from 'bcrypt';
import { GlobalRole, KstRole, PrismaClient, UserStatus } from '@prisma/client';

const prisma = new PrismaClient();

const saltRounds = 10;

async function hashPassword(password: string) {
  return bcrypt.hash(password, saltRounds);
}

async function main() {
  const ksts = [
    {
      id: 'kst1',
      name: 'KST Ngijo',
      description: 'KST UB Ngijo',
      backendUrl: process.env.KST1_URL ?? 'http://localhost:8081',
    },
    {
      id: 'kst2',
      name: 'KST Dau',
      description: 'KST UB Dau',
      backendUrl: process.env.KST2_URL ?? 'http://localhost:8082',
    },
    {
      id: 'kst3',
      name: 'KST Kepanjen',
      description: 'KST UB Kepanjen',
      backendUrl: process.env.KST3_URL ?? 'http://localhost:8083',
    },
  ];

  for (const kst of ksts) {
    await prisma.kst.upsert({
      where: { id: kst.id },
      create: kst,
      update: kst,
    });
  }

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    create: {
      username: 'admin',
      passwordHash: await hashPassword('admin123'),
      name: 'Administrator',
      globalRole: GlobalRole.SUPER_ADMIN,
      status: UserStatus.ACTIVE,
    },
    update: {
      passwordHash: await hashPassword('admin123'),
      name: 'Administrator',
      globalRole: GlobalRole.SUPER_ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  await prisma.user.upsert({
    where: { username: 'management' },
    create: {
      username: 'management',
      passwordHash: await hashPassword('management123'),
      name: 'Management User',
      globalRole: GlobalRole.MANAGEMENT,
      status: UserStatus.ACTIVE,
    },
    update: {
      passwordHash: await hashPassword('management123'),
      name: 'Management User',
      globalRole: GlobalRole.MANAGEMENT,
      status: UserStatus.ACTIVE,
    },
  });

  const budi = await prisma.user.upsert({
    where: { username: 'budi' },
    create: {
      username: 'budi',
      passwordHash: await hashPassword('budi123'),
      name: 'Budi',
      globalRole: GlobalRole.NONE,
      status: UserStatus.ACTIVE,
    },
    update: {
      passwordHash: await hashPassword('budi123'),
      name: 'Budi',
      globalRole: GlobalRole.NONE,
      status: UserStatus.ACTIVE,
    },
  });

  await prisma.userKstRole.deleteMany({ where: { userId: budi.id } });
  await prisma.userKstRole.createMany({
    data: [
      { userId: budi.id, kstId: 'kst1', role: KstRole.VIEWER },
      { userId: budi.id, kstId: 'kst2', role: KstRole.ADMIN },
      { userId: budi.id, kstId: 'kst3', role: KstRole.VIEWER },
    ],
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'SEED_DATABASE',
      description: 'Initial seed data created',
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
