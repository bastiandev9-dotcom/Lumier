<template>
  <div>
    <div class="content-header">
      <h2>Tambah Produk</h2>
      <p>Lengkapi informasi produk utama.</p>
    </div>

    <form class="admin-card admin-form" @submit.prevent="save">
      <div class="form-row">
        <div class="form-group">
          <label>Nama Produk</label>
          <input v-model="form.namaProduk" type="text" required />
        </div>
        <div class="form-group">
          <label>Slug</label>
          <input v-model="form.slug" type="text" placeholder="otomatis dari nama" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label>Brand</label>
          <select v-model="form.brandId" required>
            <option value="">Pilih Brand</option>
            <option v-for="brand in brands" :key="brand.brandId" :value="brand.brandId">
              {{ brand.namaBrand }}
            </option>
          </select>
        </div>
        <div class="form-group">
          <label>Kategori</label>
          <select v-model="form.categoryId" required>
            <option value="">Pilih Kategori</option>
            <option v-for="category in categories" :key="category.categoryId" :value="category.categoryId">
              {{ category.namaKategori }}
            </option>
          </select>
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label>Harga (Rp)</label>
          <input v-model.number="form.harga" type="number" min="0" required />
        </div>
        <div class="form-group">
          <label>Harga Diskon (Rp)</label>
          <input v-model.number="form.hargaDiskon" type="number" min="0" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label>Stok</label>
          <input v-model.number="form.stok" type="number" min="0" required />
        </div>
        <div class="form-group">
          <label>Stok Minimum</label>
          <input v-model.number="form.stokMinimum" type="number" min="0" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label>Aroma</label>
          <select v-model="form.aroma">
            <option v-for="item in aromas" :key="item" :value="item">{{ item }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>Gender</label>
          <select v-model="form.gender">
            <option value="pria">Pria</option>
            <option value="wanita">Wanita</option>
            <option value="unisex">Unisex</option>
          </select>
        </div>
      </div>

      <div class="form-group">
        <label>Gambar Utama</label>
        <div class="image-input">
          <input v-model="form.gambarUtama" type="text" required />
          <label class="btn btn-outline">
            Upload
            <input type="file" accept="image/*" hidden @change="uploadImage" />
          </label>
        </div>
        <img v-if="form.gambarUtama" :src="imageUrl(form.gambarUtama)" alt="" class="image-preview" />
      </div>

      <div class="form-group">
        <label>Deskripsi</label>
        <textarea v-model="form.deskripsi" rows="4" />
      </div>

      <div class="form-row">
        <div class="form-group">
          <label>Status</label>
          <select v-model="form.status">
            <option value="aktif">Aktif</option>
            <option value="habis">Habis</option>
            <option value="nonaktif">Nonaktif</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        <div class="form-group checkbox-group">
          <label><input v-model="form.isBestSeller" type="checkbox" /> Best Seller</label>
          <label><input v-model="form.isNewArrival" type="checkbox" /> New Arrival</label>
        </div>
      </div>

      <p v-if="error" class="auth-error">{{ error }}</p>
      <button type="submit" class="btn btn-save-admin" :disabled="saving">
        {{ saving ? 'Menyimpan...' : 'Simpan Produk' }}
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' });

const { data: brandsData } = await useFetch('/api/admin/brands');
const { data: categoriesData } = await useFetch('/api/admin/categories');
const brands = computed<any[]>(() => brandsData.value?.brands ?? []);
const categories = computed<any[]>(() => categoriesData.value?.categories ?? []);
const aromas = ['woody', 'floral', 'fresh', 'oriental', 'citrus', 'spicy', 'aquatic', 'gourmand'];

const form = reactive<any>({
  namaProduk: '',
  slug: '',
  brandId: '',
  categoryId: '',
  harga: 0,
  hargaDiskon: null,
  stok: 0,
  stokMinimum: 5,
  aroma: 'woody',
  gender: 'unisex',
  gambarUtama: '',
  deskripsi: '',
  status: 'aktif',
  isBestSeller: false,
  isNewArrival: false,
});
const saving = ref(false);
const error = ref('');

async function uploadImage(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const formData = new FormData();
  formData.append('files', file);
  try {
    const result: any = await useApi()('/admin/uploads', { method: 'POST', body: formData });
    form.gambarUtama = result.files[0].path;
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal upload gambar.';
  }
}

async function save() {
  saving.value = true;
  error.value = '';
  try {
    const result: any = await useApi()('/admin/products', {
      method: 'POST',
      body: { ...form, brandId: Number(form.brandId), categoryId: Number(form.categoryId) },
    });
    await navigateTo(`/admin/products/${result.product.productId}`);
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal menyimpan produk.';
  } finally {
    saving.value = false;
  }
}
</script>
