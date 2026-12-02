# AGENTS

Aturan kerja repo Lumier.

## Git & PR

- Jangan commit langsung ke `main`.
- Mulai dari `main` terbaru:

```bash
git switch main
git pull --ff-only
```

- Buat branch per fitur dengan prefix `feat/`, `fix/`, `chore/`, `refactor/`, atau `test/`, contoh: `feat/admin-order-api`.
- Commit per perubahan logis memakai Conventional Commits: `feat:`, `fix:`, `refactor:`, `chore:`, `test:`.
- Sebelum commit jalankan `pnpm typecheck`.
- Push branch: `git push -u origin <branch>`.
- Buka PR ke `main`: `gh pr create --base main --head <branch> --title "..." --body "..."`.
- Merge memakai `gh pr merge --squash` dan jangan hapus branch.
- Setelah merge sinkronkan lokal: `git switch main && git pull --ff-only`.
- Jangan force-push ke `main` dan jangan menghapus branch yang sudah dibuat.

## Verifikasi

- `pnpm typecheck` wajib lulus.
- Uji endpoint via HTTP bila menyentuh API.
- Uji migration Prisma bila ada perubahan schema.
- Jangan commit `.env`, `node_modules`, `dist`, atau `storage/uploads`.

## Stack

- FE: Nuxt di `apps/web` (belum dibuat).
- BE: Express di `apps/api`.
- DB layer: PostgreSQL + Prisma di `packages/database`.
- Shared contract: `packages/shared`.
- Package manager: pnpm 12.
- Node: 26.12.1 (lihat `.nvmrc`).
