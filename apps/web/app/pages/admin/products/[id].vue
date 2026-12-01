<template>
  <div>
    <div class="content-header">
      <h2>Edit Produk</h2>
      <p>{{ product?.namaProduk }}</p>
    </div>

    <form class="admin-card admin-form" @submit.prevent="save">
      <div class="form-row">
        <div class="form-group">
          <label>Nama Produk</label>
          <input v-model="form.namaProduk" type="text" required />
        </div>
        <div class="form-group">
          <label>Slug</label>
          <input v-model="form.slug" type="text" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label>Brand</label>
          <select v-model="form.brandId" required>
            <option v-for="brand in brands" :key="brand.brandId" :value="brand.brandId">
              {{ brand.namaBrand }}
            </option>
          </select>
        </div>
        <div class="form-group">
          <label>Kategori</label>
          <select v-model="form.categoryId" required>
            <option v-for="category in categories" :key="category.categoryId" :value="category.categoryId">
              {{ category.namaKategori }}
            </option>
          </select>
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label>Harga</label>
          <input v-model.number="form.harga" type="number" min="0" required />
        </div>
        <div class="form-group">
          <label>Harga Diskon</label>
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
            <input type="file" accept="image/*" hidden @change="uploadMainImage" />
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

    <div class="admin-card" style="margin-top: 24px">
      <div class="admin-card-header"><h3>Varian</h3></div>
      <form class="admin-form form-row" @submit.prevent="saveVariant">
        <div class="form-group">
          <label>Ukuran</label>
          <input v-model="variantForm.ukuran" type="text" required />
        </div>
        <div class="form-group">
          <label>Stok</label>
          <input v-model.number="variantForm.stok" type="number" min="0" />
        </div>
        <div class="form-group">
          <label>SKU</label>
          <input v-model="variantForm.sku" type="text" />
        </div>
        <div class="form-group checkbox-group">
          <label><input v-model="variantForm.isActive" type="checkbox" /> Aktif</label>
        </div>
        <div class="form-group">
          <button type="submit" class="btn btn-save-admin">
            {{ variantEditingId ? 'Simpan Varian' : 'Tambah Varian' }}
          </button>
          <button v-if="variantEditingId" type="button" class="btn btn-outline" @click="resetVariantForm">
            Batal
          </button>
        </div>
      </form>

      <div class="table-responsive">
        <table class="admin-table">
          <thead>
            <tr><th>Ukuran</th><th>Stok</th><th>SKU</th><th>Aktif</th><th>Aksi</th></tr>
          </thead>
          <tbody>
            <tr v-for="variant in product?.variants ?? []" :key="variant.variantId">
              <td>{{ variant.ukuran }}</td>
              <td>{{ variant.stok }}</td>
              <td>{{ variant.sku || '-' }}</td>
              <td>{{ variant.isActive ? 'Ya' : 'Tidak' }}</td>
              <td class="table-actions">
                <button type="button" class="btn-icon btn-edit" @click="editVariant(variant)">
                  <i class="fas fa-pen"></i>
                </button>
                <button type="button" class="btn-icon btn-delete" @click="removeVariant(variant.variantId)">
                  <i class="fas fa-trash"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="admin-card" style="margin-top: 24px">
      <div class="admin-card-header"><h3>Galeri</h3></div>
      <form class="admin-form form-row" @submit.prevent="addGallery">
        <div class="form-group">
          <label>URL Gambar</label>
          <input v-model="galleryForm.gambar" type="text" required />
        </div>
        <div class="form-group">
          <label>Urutan</label>
          <input v-model.number="galleryForm.urutan" type="number" min="0" />
        </div>
        <div class="form-group">
          <button type="submit" class="btn btn-save-admin">Tambah</button>
          <label class="btn btn-outline">
            Upload
            <input type="file" accept="image/*" hidden @change="uploadGalleryImage" />
          </label>
        </div>
      </form>

      <div class="upload-grid">
        <div v-for="item in product?.gallery ?? []" :key="item.galleryId" class="upload-thumb">
          <img :src="imageUrl(item.gambar)" :alt="item.gambar" />
          <p>Urutan {{ item.urutan }}</p>
          <button type="button" class="btn-icon btn-delete" @click="removeGallery(item.galleryId)">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </div>
    </div>

    <div class="admin-card" style="margin-top: 24px">
      <div class="admin-card-header"><h3>Notes Aroma</h3></div>
      <form class="admin-form form-row" @submit.prevent="addNote">
        <div class="form-group">
          <label>Catatan</label>
          <input v-model="noteForm.note" type="text" required />
        </div>
        <div class="form-group">
          <label>Tipe</label>
          <select v-model="noteForm.tipeNote">
            <option value="top">Top</option>
            <option value="middle">Middle</option>
            <option value="base">Base</option>
          </select>
        </div>
        <div class="form-group">
          <label>Urutan</label>
          <input v-model.number="noteForm.urutan" type="number" min="0" />
        </div>
        <div class="form-group">
          <button type="submit" class="btn btn-save-admin">Tambah</button>
        </div>
      </form>

      <div class="table-responsive">
        <table class="admin-table">
          <thead>
            <tr><th>Tipe</th><th>Catatan</th><th>Urutan</th><th>Aksi</th></tr>
          </thead>
          <tbody>
            <tr v-for="note in notes" :key="note.noteId ?? note.note">
              <td>{{ note.tipeNote }}</td>
              <td>{{ note.note }}</td>
              <td>{{ note.urutan }}</td>
              <td>
                <button type="button" class="btn-icon btn-delete" @click="removeNote(note)">
                  <i class="fas fa-trash"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <button type="button" class="btn btn-save-admin" style="margin-top: 14px" @click="saveNotes">
        Simpan Notes
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' });

const route = useRoute();
const productId = route.params.id as string;
const { data, refresh } = await useFetch(`/api/admin/products/${encodeURIComponent(productId)}`);
const product = computed<any>(() => data.value?.product ?? null);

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
const notes = reactive<any[]>([]);

watch(
  product,
  (value) => {
    if (!value) return;
    Object.assign(form, {
      namaProduk: value.namaProduk,
      slug: value.slug,
      brandId: value.brandId,
      categoryId: value.categoryId,
      harga: value.harga,
      hargaDiskon: value.hargaDiskon,
      stok: value.stok,
      stokMinimum: value.stokMinimum,
      aroma: value.aroma,
      gender: value.gender,
      gambarUtama: value.gambarUtama,
      deskripsi: value.deskripsi,
      status: value.status,
      isBestSeller: value.isBestSeller,
      isNewArrival: value.isNewArrival,
    });
    notes.splice(0, notes.length, ...value.notes.map((note: any) => ({ ...note })));
  },
  { immediate: true }
);

async function uploadMainImage(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const formData = new FormData();
  formData.append('files', file);
  const result: any = await useApi()('/admin/uploads', { method: 'POST', body: formData });
  form.gambarUtama = result.files[0].path;
}

async function save() {
  saving.value = true;
  error.value = '';
  try {
    await useApi()(`/admin/products/${encodeURIComponent(productId)}`, { method: 'PATCH', body: form });
    await refresh();
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal menyimpan produk.';
  } finally {
    saving.value = false;
  }
}

const variantForm = reactive<any>({ ukuran: '', stok: 0, sku: '', isActive: true });
const variantEditingId = ref<number | null>(null);

function resetVariantForm() {
  variantEditingId.value = null;
  Object.assign(variantForm, { ukuran: '', stok: 0, sku: '', isActive: true });
}

function editVariant(variant: any) {
  variantEditingId.value = variant.variantId;
  Object.assign(variantForm, {
    ukuran: variant.ukuran,
    stok: variant.stok,
    sku: variant.sku ?? '',
    isActive: variant.isActive,
  });
}

async function saveVariant() {
  if (variantEditingId.value) {
    await useApi()(`/admin/products/${encodeURIComponent(productId)}/variants`, {
      method: 'PATCH',
      body: { variantId: variantEditingId.value, ...variantForm },
    });
  } else {
    await useApi()(`/admin/products/${encodeURIComponent(productId)}/variants`, {
      method: 'POST',
      body: variantForm,
    });
  }
  resetVariantForm();
  await refresh();
}

async function removeVariant(variantId: number) {
  await useApi()(`/admin/products/${encodeURIComponent(productId)}/variants`, {
    method: 'DELETE',
    body: { variantId },
  });
  await refresh();
}

const galleryForm = reactive<any>({ gambar: '', urutan: 0 });

async function addGallery() {
  await useApi()(`/admin/products/${encodeURIComponent(productId)}/gallery`, {
    method: 'POST',
    body: galleryForm,
  });
  galleryForm.gambar = '';
  galleryForm.urutan = 0;
  await refresh();
}

async function uploadGalleryImage(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const formData = new FormData();
  formData.append('files', file);
  const result: any = await useApi()('/admin/uploads', { method: 'POST', body: formData });
  galleryForm.gambar = result.files[0].path;
}

async function removeGallery(galleryId: number) {
  await useApi()(`/admin/products/${encodeURIComponent(productId)}/gallery`, {
    method: 'DELETE',
    body: { galleryId },
  });
  await refresh();
}

const noteForm = reactive<any>({ note: '', tipeNote: 'middle', urutan: 0 });

function addNote() {
  notes.push({ ...noteForm });
  noteForm.note = '';
  noteForm.tipeNote = 'middle';
  noteForm.urutan = 0;
}

function removeNote(note: any) {
  const index = notes.indexOf(note);
  if (index >= 0) notes.splice(index, 1);
}

async function saveNotes() {
  await useApi()(`/admin/products/${encodeURIComponent(productId)}/notes`, {
    method: 'PUT',
    body: { notes },
  });
  await refresh();
}
</script>
