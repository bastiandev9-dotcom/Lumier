<template>
  <div>
    <div class="content-header">
      <h2>Kelola Brand</h2>
      <p>Tambah dan edit brand parfum.</p>
    </div>

    <div class="admin-grid-2">
      <div class="admin-card">
        <div class="admin-card-header">
          <h3>{{ editingId ? 'Edit Brand' : 'Tambah Brand' }}</h3>
        </div>
        <form class="admin-form" @submit.prevent="save">
          <div class="form-group">
            <label>Nama Brand</label>
            <input v-model="form.namaBrand" type="text" required />
          </div>
          <div class="form-group">
            <label>Slug</label>
            <input v-model="form.slug" type="text" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Logo URL</label>
              <input v-model="form.logo" type="text" />
            </div>
            <div class="form-group">
              <label>Negara Asal</label>
              <input v-model="form.negaraAsal" type="text" />
            </div>
          </div>
          <div class="form-group">
            <label>Website</label>
            <input v-model="form.website" type="text" />
          </div>
          <div class="form-group">
            <label>Deskripsi</label>
            <textarea v-model="form.deskripsi" rows="3" />
          </div>
          <div class="form-group">
            <label><input v-model="form.isActive" type="checkbox" /> Aktif</label>
          </div>
          <button type="submit" class="btn btn-save-admin" :disabled="saving">
            {{ saving ? 'Menyimpan...' : 'Simpan' }}
          </button>
          <button v-if="editingId" type="button" class="btn btn-outline" style="margin-left: 8px" @click="resetForm">
            Batal
          </button>
        </form>
        <p v-if="message" class="auth-success" style="margin-top: 14px">{{ message }}</p>
        <p v-if="error" class="auth-error" style="margin-top: 14px">{{ error }}</p>
      </div>

      <div class="admin-card">
        <div class="admin-card-header"><h3>Daftar Brand</h3></div>
        <div class="table-responsive">
          <table class="admin-table">
            <thead>
              <tr><th>Nama</th><th>Slug</th><th>Produk</th><th>Aktif</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              <tr v-for="item in brands" :key="item.brandId">
                <td><strong>{{ item.namaBrand }}</strong></td>
                <td>{{ item.slug }}</td>
                <td>{{ item.productCount }}</td>
                <td>{{ item.isActive ? 'Ya' : 'Tidak' }}</td>
                <td class="table-actions">
                  <button type="button" class="btn-icon btn-edit" @click="edit(item)">
                    <i class="fas fa-pen"></i>
                  </button>
                  <button type="button" class="btn-icon btn-delete" @click="remove(item.brandId)">
                    <i class="fas fa-trash"></i>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' });

const { data, refresh } = await useFetch('/api/admin/brands');
const brands = computed<any[]>(() => data.value?.brands ?? []);

const editingId = ref<number | null>(null);
const saving = ref(false);
const message = ref('');
const error = ref('');
const form = reactive<any>({
  namaBrand: '',
  slug: '',
  logo: '',
  deskripsi: '',
  negaraAsal: '',
  website: '',
  isActive: true,
});

function resetForm() {
  editingId.value = null;
  Object.assign(form, {
    namaBrand: '',
    slug: '',
    logo: '',
    deskripsi: '',
    negaraAsal: '',
    website: '',
    isActive: true,
  });
}

function edit(item: any) {
  editingId.value = item.brandId;
  Object.assign(form, {
    namaBrand: item.namaBrand,
    slug: item.slug,
    logo: item.logo ?? '',
    deskripsi: item.deskripsi ?? '',
    negaraAsal: item.negaraAsal ?? '',
    website: item.website ?? '',
    isActive: item.isActive,
  });
}

async function save() {
  saving.value = true;
  message.value = '';
  error.value = '';
  try {
    if (editingId.value) {
      await useApi()(`/admin/brands/${editingId.value}`, { method: 'PATCH', body: form });
      message.value = 'Brand diperbarui.';
    } else {
      await useApi()('/admin/brands', { method: 'POST', body: form });
      message.value = 'Brand ditambahkan.';
    }
    resetForm();
    await refresh();
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal menyimpan brand.';
  } finally {
    saving.value = false;
  }
}

async function remove(id: number) {
  if (!confirm('Hapus brand ini?')) return;
  try {
    await useApi()(`/admin/brands/${id}`, { method: 'DELETE' });
    await refresh();
  } catch (err: any) {
    alert(err?.data?.error || 'Gagal menghapus brand.');
  }
}
</script>
