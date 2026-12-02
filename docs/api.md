# Lumier API — Dokumentasi Backend

Dokumentasi ini hanya mencakup **API backend** (`apps/api`, Express). Frontend Nuxt
tidak dibahas di sini.

## Ringkasan

| Item | Nilai |
| --- | --- |
| Base URL (lokal) | `http://localhost:4000` |
| Prefix API | `/api` |
| Format request/response | JSON (`application/json`), kecuali Auth.js dan upload multipart |
| Autentikasi | Cookie session lewat Auth.js (`@auth/express`) |
| Guest cart | Cookie `lumier_guest` (httpOnly, sameSite=lax, 30 hari) |
| Rate limit API | 300 request / 15 menit per IP |
| Rate limit auth | 30 request / 15 menit per IP (di-skip saat `NODE_ENV=test`) |

### Autentikasi & Otorisasi

- Sesi login disimpan pada cookie (httpOnly; `secure` aktif di production).
- `requireAuth` → `401 { "error": "Silakan masuk terlebih dahulu" }` jika belum login.
- `requireAdmin` → `401` jika belum login, `403 { "error": "Akses khusus admin" }` jika bukan admin.
- Akses data milik user dibatasi lewat `userId` dari sesi (bukan dari body/query).

### Format Error Umum

| Status | Body | Penyebab |
| --- | --- | --- |
| 400 | `{ "error": "Data tidak valid", "details": {...} }` | Validasi body (Zod) |
| 400 | `{ "error": "Parameter tidak valid", "details": {...} }` | Validasi query (Zod) |
| 400 | `{ "error": "<pesan>" }` | Validasi bisnis (mis. transisi status tidak sah) |
| 401 | `{ "error": "Silakan masuk terlebih dahulu" }` | Belum login |
| 403 | `{ "error": "Akses khusus admin" }` | Bukan admin |
| 404 | `{ "error": "<pesan>" }` | Data tidak ditemukan |
| 404 | `{ "error": "Not found" }` | Route tidak dikenal |
| 409 | `{ "error": "<pesan>" }` | Konflik (slug dipakai, stok kurang, dll.) |
| 413 | `{ "error": "Ukuran file terlalu besar" }` | Upload melebihi batas |
| 500 | `{ "error": "Terjadi kesalahan server" }` | Error tak terduga |

### Enum Penting

- **OrderStatus**: `pending`, `diproses`, `dikirim`, `selesai`, `batal`, `refund`
- **statusBayar (PaymentStatus)**: `belum`, `pending`, `lunas`, `gagal`
- **PaymentVerificationStatus**: `pending`, `success`, `failed`, `expired`, `refunded`
- **ProductStatus**: `aktif`, `habis`, `nonaktif`, `draft`
- **Role**: `customer`, `admin`
- **UserStatus**: `aktif`, `nonaktif`, `diblokir`
- **Aroma**: `woody`, `floral`, `fresh`, `oriental`, `citrus`, `spicy`, `aquatic`, `gourmand`
- **Gender**: `pria`, `wanita`, `unisex`
- **Tipe note**: `top`, `middle`, `base`
- **Kurir**: `jne`, `jnt`, `sicepat`, `anteraja`
- **Metode bayar**: `transfer_bca`, `transfer_bni`, `transfer_mandiri`, `cod`

---

## Health & Aset Statis

| Method | Path | Auth | Keterangan |
| --- | --- | --- | --- |
| GET | `/health` | Publik | `{ ok: true, env }` |
| GET | `/assets/images/products/<file>` | Publik | File gambar produk (static) |

---

## Auth

### Endpoint kustom (`apps/api/src/routes/auth.ts`)

| Method | Path | Auth | Body | Response |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | Publik | `{ nama, email, password, telepon? }` | `201 { user: { id, nama, email, role } }` |
| POST | `/api/auth/forgot-password` | Publik | `{ email }` | `{ ok, message, devLink? }` (`devLink` hanya non-production) |
| POST | `/api/auth/reset-password` | Publik | `{ token, password }` | `{ ok, message }` |
| GET | `/api/auth/me` | Opsional | - | `{ user }` atau `{ user: null }` |
| PATCH | `/api/auth/me` | User | `{ nama?, telepon?, avatar? }` | `{ user }` |
| POST | `/api/auth/change-password` | User | `{ currentPassword, newPassword }` | `{ ok, message }` |

Catatan validasi:
- `register`: `nama` 3–100, `email` valid, `password` 6–72.
- `change-password`: `newPassword` 6–72; password lama diverifikasi.

### Endpoint Auth.js

Prefix `/api/auth` juga melayani handler Auth.js (credentials):

| Method | Path | Keterangan |
| --- | --- | --- |
| GET | `/api/auth/csrf` | Ambil CSRF token |
| POST | `/api/auth/callback/credentials` | Login credentials (form-urlencoded: `csrfToken`, `email`, `password`, `redirect=false`) |
| GET | `/api/auth/session` | Sesi aktif |
| POST | `/api/auth/signout` | Logout |

Contoh login (dipakai frontend):

```
GET  /api/auth/csrf
POST /api/auth/callback/credentials
Body (x-www-form-urlencoded): csrfToken, email, password, redirect=false
```

---

## Katalog (Publik)

| Method | Path | Query | Response |
| --- | --- | --- | --- |
| GET | `/api/products` | `brand`, `kategori`, `aroma`, `gender` (CSV id/slug), `q`, `sort`, `page`, `limit`, `hargaMin`, `hargaMax`, `bestSeller`, `newArrival` | `{ products, pagination }` |
| GET | `/api/products/:id/reviews` | `page`, `limit` | `{ reviews, pagination }` |
| GET | `/api/products/:slug` | - | `{ product }` (detail + varian, galeri, notes, review) |
| GET | `/api/categories` | - | `{ categories }` (aktif) |
| GET | `/api/brands` | - | `{ brands }` (aktif) |

- `sort`: `terbaru` (default), `termurah`, `termahal`, `nama`, `terlaris`.
- `brand`/`kategori` menerima daftar dipisah koma (id atau slug).
- `bestSeller`/`newArrival`: `true`/`1`.
- Produk detail hanya untuk `status` = `aktif`.

---

## Keranjang (Guest & User)

Mounted di `/api/cart` dengan `attachGuest`. Pemilik keranjang ditentukan dari sesi
(jika login) atau cookie `lumier_guest` (jika guest). Semua response mengembalikan
objek keranjang yang telah dinormalisasi.

| Method | Path | Auth | Body | Keterangan |
| --- | --- | --- | --- | --- |
| GET | `/api/cart` | Guest/User | - | Ambil keranjang |
| POST | `/api/cart/items` | Guest/User | `{ productId, variantId?, qty?, catatan? }` | Tambah item (201 baru / 200 update) |
| PATCH | `/api/cart/items/:id` | Guest/User | `{ qty }` | Ubah qty |
| DELETE | `/api/cart/items/:id` | Guest/User | - | Hapus item |
| DELETE | `/api/cart` | Guest/User | - | Kosongkan keranjang |
| POST | `/api/cart/merge` | User | - | Gabungkan keranjang guest ke user |
| POST | `/api/cart/promo` | Guest/User | `{ kode }` | Validasi promo → `{ promo, subtotal, diskon, total }` |

Catatan:
- `qty` 1–999; stok produk/varian divalidasi.
- Harga item disimpan saat ditambahkan (`hargaSatuan`).
- Promo divalidasi terhadap subtotal keranjang saat ini.

---

## Wishlist (User)

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/wishlist` | - | `{ wishlist }` |
| POST | `/api/wishlist` | `{ productId }` | `{ wishlisted: boolean }` (toggle) |
| DELETE | `/api/wishlist/:productId` | - | `{ wishlisted: false }` |

Semua endpoint memakai `requireAuth` dan hanya mengakses wishlist milik user.

---

## Alamat (User)

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/addresses` | - | `{ addresses }` |
| POST | `/api/addresses` | `{ label?, namaPenerima, telepon, alamatLengkap, kota, kecamatan?, kodepos, isDefault? }` | `201 { address }` |
| PATCH | `/api/addresses/:id` | sebagian field di atas | `{ address }` |
| DELETE | `/api/addresses/:id` | - | `{ addresses }` |
| POST | `/api/addresses/:id/default` | - | `{ address }` |

Semua memakai `requireAuth` dan dibatasi `userId` pemilik.

---

## Checkout (User)

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/checkout/options` | - | `{ couriers, paymentMethods, addresses, codFee }` |
| POST | `/api/checkout` | `{ addressId }` **atau** `{ nama, telepon, alamat, kota, kodepos }`, plus `kurir`, `metodeBayar`, `promoCode?` | `201 { order }` |

Perilaku `POST /api/checkout`:
- Memvalidasi stok produk & varian (dan mengunci baris via transaksi serializable).
- Menghitung `subtotal + ongkir + codFee - diskon`.
- Membuat `order` (`status: pending`), `order_items`, `payment` (`status: pending`),
  `order_status_log` awal.
- Mengurangi stok, menambah `totalTerjual`, menaikkan pemakaian promo.
- Menghapus item keranjang yang dipakai.

Respons `order` berisi detail lengkap (items, payments, statusLogs).

---

## Pesanan (User)

| Method | Path | Auth | Query/Body | Response |
| --- | --- | --- | --- | --- |
| GET | `/api/orders` | User | `status?`, `page`, `limit` | `{ orders, pagination }` |
| GET | `/api/orders/track/:code` | Publik | - | `{ tracking }` |
| GET | `/api/orders/:id` | User/Admin | - | `{ order }` (owner atau admin) |
| POST | `/api/orders/:id/payment` | User | - | `{ order }` |
| POST | `/api/orders/:id/reviews` | User | `{ productId, rating, komentar? }` | `201 { review, product }` |

`POST /api/orders/:id/payment`:
- Hanya untuk order milik user dengan status `pending`.
- Transisi `pending → diproses`, `statusBayar → pending`, menambah status log
  "Pembayaran dimulai oleh customer". Panggilan ulang ditolak `400`.

`POST /api/orders/:id/reviews`:
- Hanya untuk order milik user berstatus `selesai`.
- Satu review per produk per order; memperbarui `ratingAvg` & `totalReview` produk.

---

## Pengaturan Publik

| Method | Path | Response |
| --- | --- | --- |
| GET | `/api/settings/public` | `{ settings: [{ key, label, value }] }` |

Berisi info toko: `store_name`, `store_email`, `store_phone`, `store_address`,
`store_whatsapp`, `store_instagram`.

---

## Admin

Semua endpoint di bawah `/api/admin` memakai `requireAdmin` (401 belum login, 403 bukan admin).

### Dashboard

| Method | Path | Response |
| --- | --- | --- |
| GET | `/api/admin/dashboard` | `{ stats, monthlySales, bestSellers, recentOrders }` |

- `stats`: `revenue` (order selesai), `totalOrders`, `activeProducts`, `totalCustomers`.
- `monthlySales`: 12 bulan (tahun berjalan).
- `bestSellers`: 5 produk terlaris.
- `recentOrders`: 5 order terbaru.

### Pesanan

| Method | Path | Query/Body | Response |
| --- | --- | --- | --- |
| GET | `/api/admin/orders` | `status?`, `q?`, `page`, `limit` | `{ orders, pagination }` |
| GET | `/api/admin/orders/:id` | - | `{ order }` |
| PATCH | `/api/admin/orders/:id/status` | `{ status, resi?, keterangan? }` | `{ order }` |
| DELETE | `/api/admin/orders/:id` | - | `{ ok: true }` (hanya `batal`/`refund`) |

Aturan transisi status:

```
pending  → diproses | batal
diproses → dikirim  | batal
dikirim  → selesai  | batal
selesai  → refund
batal / refund → (terminal)
```

- Resi otomatis dibuat saat status menjadi `dikirim` bila belum diisi.
- Status `batal`/`refund` mengembalikan stok (sekali; dijaga `stockRestoredAt`).

### Pembayaran

| Method | Path | Query/Body | Response |
| --- | --- | --- | --- |
| GET | `/api/admin/payments` | `status?`, `metode?`, `q?`, `page`, `limit` | `{ payments, pagination }` |
| PATCH | `/api/admin/payments/:id/verify` | `{ status: "success"\|"failed", buktiTransfer?, namaPengirim?, bankPengirim? }` | `{ payment, order }` |

Verifikasi mengubah `order.statusBayar` menjadi `lunas`/`gagal` dan mengisi `paidAt`
saat sukses. Pembayaran yang sudah `success`/`refunded` ditolak `409`.

### Produk

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/admin/products` | query `q?`, `status?`, `brandId?`, `categoryId?`, `page`, `limit` | `{ products, pagination }` |
| GET | `/api/admin/products/:id` | - | `{ product }` |
| POST | `/api/admin/products` | lihat skema di bawah | `201 { product }` |
| PATCH | `/api/admin/products/:id` | partial skema | `{ product }` |
| DELETE | `/api/admin/products/:id` | - | `{ ok: true }` (gagal bila sudah dipakai order) |
| POST | `/api/admin/products/:id/variants` | `{ ukuran, stok?, sku?, isActive? }` | `201 { variant }` |
| PATCH | `/api/admin/products/:id/variants` | `{ variantId, ukuran?, stok?, sku?, isActive? }` | `{ variant }` |
| DELETE | `/api/admin/products/:id/variants` | `{ variantId }` | `{ ok: true }` |
| POST | `/api/admin/products/:id/gallery` | `{ gambar, urutan? }` atau array-nya | `201 { gallery, count }` |
| DELETE | `/api/admin/products/:id/gallery` | `{ galleryId }` | `{ ok: true }` |
| PUT | `/api/admin/products/:id/notes` | `{ notes: [{ note, tipeNote?, urutan? }] }` | `{ notes }` |

Skema produk:
```json
{
  "namaProduk": "string",
  "slug": "string?",
  "brandId": 1,
  "categoryId": 1,
  "harga": 100000,
  "hargaDiskon": null,
  "deskripsi": "",
  "aroma": "woody",
  "gender": "unisex",
  "stok": 0,
  "stokMinimum": 5,
  "gambarUtama": "assets/images/products/xxx.webp",
  "status": "aktif",
  "isBestSeller": false,
  "isNewArrival": false
}
```

### Kategori

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/admin/categories` | - | `{ categories }` |
| POST | `/api/admin/categories` | `{ namaKategori, slug?, deskripsi?, icon?, urutan?, isActive? }` | `201 { category }` |
| PATCH | `/api/admin/categories/:id` | partial | `{ category }` |
| DELETE | `/api/admin/categories/:id` | - | `{ ok: true }` (gagal bila masih dipakai produk) |

### Brand

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/admin/brands` | - | `{ brands }` |
| POST | `/api/admin/brands` | `{ namaBrand, slug?, logo?, deskripsi?, negaraAsal?, website?, isActive? }` | `201 { brand }` |
| PATCH | `/api/admin/brands/:id` | partial | `{ brand }` |
| DELETE | `/api/admin/brands/:id` | - | `{ ok: true }` (gagal bila masih dipakai produk) |

### User

| Method | Path | Query/Body | Response |
| --- | --- | --- | --- |
| GET | `/api/admin/users` | `q?`, `role?`, `status?`, `page`, `limit` | `{ users, pagination }` |
| PATCH | `/api/admin/users/:id` | `{ role?, status? }` | `{ user }` |
| DELETE | `/api/admin/users/:id` | - | `{ ok: true }` |

Proteksi:
- Tidak bisa menurunkan role admin terakhir; tidak bisa menurunkan/menghapus akun sendiri.
- User yang masih punya order tidak bisa dihapus.

### Pengaturan Toko

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/admin/settings` | - | `{ settings }` |
| PUT | `/api/admin/settings` | object key berikut (opsional sebagian) | `{ settings }` |

Key yang didukung: `store_name`, `store_email`, `store_phone`, `store_address`,
`store_whatsapp`, `store_instagram`, `bank_bca`, `bank_bni`, `bank_mandiri`,
`cod_fee`. Nilai `cod_fee` harus angka ≥ 0.

### Laporan

| Method | Path | Query | Response |
| --- | --- | --- | --- |
| GET | `/api/admin/reports` | `bulan` (1–12), `tahun` | `{ period, summary, harian, produkTerlaris }` |
| GET | `/api/admin/reports/export.csv` | `bulan`, `tahun` | File CSV (`text/csv`, BOM UTF-8) |

`summary`: `totalOrder`, `totalNilai`, `revenue`, `dibatalkan`, `refund`.

### Upload

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/admin/uploads` | - | `{ files }` |
| POST | `/api/admin/uploads` | `multipart/form-data` field `files` (multiple) dan/atau `file` | `201 { files }` |

Aturan upload:
- MIME diizinkan: `image/jpeg`, `image/png`, `image/webp`.
- Maksimal 5 MB per file, maksimal 10 file.
- Gambar diproses dengan `sharp`: auto-rotate, resize maksimal lebar 1600 px,
  dikonversi ke WebP (quality 82), disimpan ke `UPLOAD_DIR/assets/images/products`.

---

## Alur Singkat (Contoh)

### Guest → Checkout

1. `POST /api/cart/items` (tanpa login; cookie guest otomatis dibuat).
2. (Opsional) `POST /api/auth/callback/credentials` untuk login.
3. `POST /api/cart/merge` untuk menggabungkan keranjang guest.
4. `GET /api/checkout/options` untuk alamat/kurir/metode bayar.
5. `POST /api/checkout` untuk membuat order.
6. `GET /api/orders/track/:code` untuk lacak (publik).

### Pembayaran Order

1. `GET /api/orders?status=pending`.
2. `POST /api/orders/:id/payment` → status order `diproses`, `statusBayar` `pending`.
3. Admin: `PATCH /api/admin/payments/:id/verify` → `statusBayar` `lunas`/`gagal`.

### Update Status oleh Admin

1. `PATCH /api/admin/orders/:id/status` dengan `{ "status": "dikirim" }`
   (resi otomatis dibuat bila kosong).
2. `PATCH ... { "status": "selesai" }` setelah barang diterima.
