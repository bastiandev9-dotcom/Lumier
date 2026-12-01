import { prisma } from '../src/lib/prisma.js';
import { hashPassword } from '../src/lib/password.js';

const demoUsers = [
  {
    email: 'admin@lumier.com',
    nama: 'Admin Lumiere',
    password: 'admin123',
    telepon: null as string | null,
    role: 'admin' as const,
    status: 'aktif' as const,
  },
  {
    email: 'customer@email.com',
    nama: 'Customer Test',
    password: 'password123',
    telepon: '081234567890',
    role: 'customer' as const,
    status: 'aktif' as const,
  },
  {
    email: 'Bastian@gmail.com',
    nama: 'Bastian',
    password: 'password123',
    telepon: '085554567852',
    role: 'customer' as const,
    status: 'aktif' as const,
  },
];

async function main() {
  for (const demo of demoUsers) {
    const passwordHash = await hashPassword(demo.password);
    await prisma.user.upsert({
      where: { email: demo.email },
      update: { passwordHash },
      create: {
        email: demo.email,
        nama: demo.nama,
        telepon: demo.telepon,
        passwordHash,
        role: demo.role,
        status: demo.status,
      },
    });
  }
  console.log(`Seed selesai: ${demoUsers.length} akun demo diperbarui.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
