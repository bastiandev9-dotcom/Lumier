# Lumier

Monorepo pnpm untuk aplikasi Lumier.

## Struktur

```text
apps/
  api/            # BE: Express
  web/            # FE: Nuxt (belum dibuat)
packages/
  database/       # DB layer: Prisma schema, migrations, seed, ETL
  shared/         # kontrak bersama FE/BE: konstanta, format, tipe
```

## Perintah

```bash
pnpm install
pnpm db:generate
pnpm dev
pnpm typecheck
pnpm build
pnpm db:migrate
pnpm db:seed
```

## Environment

- `.env` berada di root repo dan tidak di-commit.
- Salin dari `.env.example` lalu sesuaikan.
