# Lumier — Handover / Go-Live (Phase 9)

Dokumen serah-terima akhir proyek Lumier (migrasi PHP/MySQL → Node/PostgreSQL).
Tujuan: memastikan stack baru dapat dijalankan, diverifikasi, dan dioperasikan tanpa dependensi PHP/MySQL.

> Kredensial, nilai `.env`, akun demo, dan checksum backup **tidak** ditulis di sini.
> Lihat dokumen rahasia lokal: `D:\DOWNLOAD\Coding\Lumier-handover\CREDENTIALS.md`.

## 1. Stack

| Lapisan | Teknologi |
|---------|-----------|
| Frontend | Nuxt 4 (`apps/web`), Vue 3, Tailwind, Chart.js, jsPDF |
| Backend | Express 5 (`apps/api`), TypeScript, Zod, pino |
| Auth | Auth.js (`@auth/express`, experimental) + JWT/cookie |
| Database | PostgreSQL 17 + Prisma (`packages/database`) |
| Contract | `packages/shared` |
| Tooling | pnpm 12, Node 24.11+/26 |

## 2. Prasyarat

- Node.js sesuai `.nvmrc` (^24.11.0 || >=26).
- pnpm 12 (`corepack enable`).
- PostgreSQL 17 berjalan di `localhost:5432`.
- Tidak diperlukan PHP atau MySQL.

## 3. Setup dari nol

```bash
pnpm install
cp .env.example .env        # lalu isi DATABASE_URL, AUTH_SECRET, dll.
pnpm db:generate
pnpm db:migrate             # atau db:migrate:deploy untuk lingkungan baru
pnpm db:seed                # akun demo, produk, promo
pnpm dev                    # API :4000 + web :3000
```

Verifikasi cepat:
- `http://localhost:4000/health` → `{ "ok": true }`
- `http://localhost:3000` → halaman toko

## 4. Build & jalankan

```bash
pnpm typecheck
pnpm build
pnpm --filter @lumier/api start     # node dist/server.js
pnpm --filter @lumier/web preview   # Nuxt preview
```

> Sesuai arahan, proyek ini **tidak dideploy**; dokumen ini menyiapkan langkah build/run bila diperlukan.

## 5. Backup & restore

Backup lokal Phase 9: `D:\DOWNLOAD\Coding\Lumier-backups\20261202-223629`

- `lumier.dump` — custom format (`pg_restore`)
- `lumier.sql` — plain SQL (`psql`)
- `uploads-seed-product-images/` — 13 gambar seed
- `uploads-runtime/` — isi `apps/api/storage/uploads`
- `MANIFEST.txt` — hash SHA256 + invariant DB

Prosedur backup rutin:

```bash
pg_dump -h localhost -p 5432 -U postgres -d lumier -Fc -f lumier-$(date +%Y%m%d).dump
# salin juga:
#   apps/api/storage/uploads
#   apps/api/assets/images/products
```

Restore:

```bash
pg_restore -h localhost -p 5432 -U postgres -d lumier --clean --if-exists lumier.dump
# atau: psql -h localhost -p 5432 -U postgres -d lumier -f lumier.sql
pnpm db:generate
```

## 6. Hasil verifikasi Phase 9

| Uji | Hasil |
|-----|-------|
| `pnpm typecheck` (shared, database, api, web) | Lulus (exit 0) |
| `pnpm --filter @lumier/web build` | Sukses |
| Smoke test HTTP semua role | **44/44 PASS** |
| Backup + `pg_restore --list` | Exit 0, 233 entri |
| Migrasi Prisma | 4 applied, 0 failed |
| Invariant stok | 0 stok negatif (produk & varian) |

Cakupan smoke test:
- Publik: health, produk (+detail), kategori, brand, settings, tracking order valid/invalid.
- Guard 401: orders, wishlist, alamat, admin dashboard, pembayaran.
- Guest: cookie guest, tambah item, promo `LUMIERE10`, kosongkan cart.
- Admin: login, dashboard, orders, products, categories, brands, users, payments, reports, settings, uploads.
- Customer: login, daftar/detail order, wishlist, alamat, checkout options, ditolak dari admin (403).

Data saat verifikasi: 23 order, 12 produk, 12 varian, 4 user, 1 promo, 3 kategori, 11 brand, 11 payment, 1 review.

## 7. Known limitations

1. **Pembayaran manual tanpa gateway** — customer memilih metode lalu konfirmasi; verifikasi dilakukan admin. Tidak ada integrasi Midtrans/Xendit dsb.
2. **Email reset password via SMTP belum aktif by default** — `SMTP_*` kosong; alur reset butuh konfigurasi SMTP.
3. **Auth.js Express masih experimental** (`@auth/express` 0.12.3) — pantau breaking changes saat upgrade.
4. **Upload gambar disimpan di disk lokal** (`UPLOAD_DIR`), bukan object storage; backup folder uploads wajib disertakan.
5. **Belum ada automated E2E browser** (Playwright/Cypress tidak terpasang). QA memakai typecheck, build, dan smoke test HTTP.
6. **`AUTH_SECRET` default hanya dev** — wajib diganti untuk lingkungan nyata.
7. **Rate limit** API 300 req/15 menit dan auth 30 req/15 menit (dinonaktifkan saat test).
8. **Guest cart** memakai cookie `lumier_guest`; digabung ke cart user saat login.

## 8. Definition of Done

| Kriteria | Status | Bukti |
|----------|--------|-------|
| Tidak ada dependensi PHP/MySQL saat runtime; API + Nuxt + PostgreSQL penuh | ✅ | 0 file `.php`, 0 dependensi mysql/php; stack Node+PG |
| Semua halaman/fitur PHP lama tersedia dengan perilaku setara | ✅ fungsional | Implementasi fase 1–8; paritas visual penuh perlu UAT manual |
| Data migrasi utuh; akun demo, promo, order lama, tracking berfungsi | ✅ | 23 order, promo `LUMIERE10`, tracking `LMR-9A1A37FA` 200, login demo OK |
| Stok berkurang saat checkout, kembali saat batal/refund, tanpa oversell | ✅ | Decrement atomik `stok >= qty` dalam transaksi serializable; restore saat batal/refund; 0 stok negatif |
| Tampilan Tailwind konsisten & responsif di semua breakpoint | ⚠️ | Build/typecheck lulus; verifikasi visual manual disarankan |
| Test API + E2E lulus; dokumentasi setup/deploy lengkap | ⚠️ | API smoke 44/44 ✅; E2E otomatis belum tersedia; dokumentasi ✅ (`docs/api.md`, dokumen ini) |

## 9. Artefak handover

- `docs/api.md` — dokumentasi API backend.
- `docs/handover.md` — dokumen ini.
- `D:\DOWNLOAD\Coding\Lumier-handover\CREDENTIALS.md` — kredensial/env (rahasia, jangan commit).
- `D:\DOWNLOAD\Coding\Lumier-backups\20261202-223629\` — backup DB + upload + manifest.

## 10. Rekomendasi pasca-handover

1. Ganti `AUTH_SECRET` dan kredensial DB sebelum dipakai publik.
2. Konfigurasi SMTP agar reset password berfungsi.
3. Tambahkan automated E2E (Playwright) untuk alur kritis: checkout, pembayaran manual, verifikasi admin.
4. Pindahkan upload ke object storage bila trafik bertambah.
5. Jadwalkan backup DB + folder uploads berkala; uji restore minimal sekali.
