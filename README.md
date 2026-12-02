# Lumier

Monorepo pnpm untuk aplikasi Lumier.

## Struktur

```text
apps/
  api/            # BE: Express
  web/            # FE: Nuxt 4
packages/
  database/       # DB layer: Prisma schema, migrations, seed, ETL
  shared/         # kontrak bersama FE/BE: konstanta, format, tipe
```

## Dokumentasi

- API backend: [`docs/api.md`](docs/api.md)
- Handover / go-live, setup, backup, known limitations: [`docs/handover.md`](docs/handover.md)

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
