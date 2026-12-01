import Credentials from '@auth/express/providers/credentials';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { verifyPassword } from '@lumier/shared/server';

export const authConfig = {
  secret: env.AUTH_SECRET,
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials: Record<string, unknown> | undefined) {
        const email = String(credentials?.email ?? '').trim().toLowerCase();
        const password = String(credentials?.password ?? '');
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || user.status !== 'aktif') return null;

        const valid = await verifyPassword(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: String(user.userId),
          email: user.email,
          name: user.nama,
          role: user.role,
          status: user.status,
        } as any;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }: any) {
      if (user) {
        token.userId = user.id;
        token.role = user.role;
        token.status = user.status;
      }
      return token;
    },
    async session({ session, token }: any) {
      if (token?.userId) {
        session.user = session.user ?? {};
        session.user.id = token.userId;
        session.user.role = token.role;
        session.user.status = token.status;
      }
      return session;
    },
  },
} as any;
