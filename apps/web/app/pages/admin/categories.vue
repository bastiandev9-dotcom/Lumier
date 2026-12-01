<template>
  <div>
    <div class="content-header">
      <h2>Kelola Kategori</h2>
      <p>Tambah dan edit kategori produk.</p>
    </div>

    <div class="admin-grid-2">
      <div class="admin-card">
        <div class="admin-card-header">
          <h3>{{ editingId ? 'Edit Kategori' : 'Tambah Kategori' }}</h3>
        </div>
        <form class="admin-form" @submit.prevent="save">
          <div class="form-group">
            <label>Nama Kategori</label>
            <input v-model="form.namaKategori" type="text" required />
          </div>
          <div class="form-group">
            <label>Slug</label>
            <input v-model="form.slug" type="text" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Urutan</label>
              <input v-model.number="form.urutan" type="number" min="0" />
            </div>
            <div class="form-group">
              <label>Icon</label>
              <input v-model="form.icon" type="text" />
            </div>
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
        <div class="admin-card-header"><h3>Daftar Kategori</h3></div>
        <div class="table-responsive">
          <table class="admin-table">
            <thead>
              <tr><th>Nama</th><th>Slug</th><th>Produk</th><th>Urutan</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              <tr v-for="item in categories" :key="item.categoryId">
                <td><strong>{{ item.namaKategori }}</strong></td>
                <td>{{ item.slug }}</td>
                <td>{{ item.productCount }}</td>
                <td>{{ item.urutan }}</td>
                <td class="table-actions">
                  <button type="button" class="btn-icon btn-edit" @click="edit(item)">
                    <i class="fas fa-pen"></i>
                  </button>
                  <button type="button" class="btn-icon btn-delete" @click="remove(item.categoryId)">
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

const { data, refresh } = await useFetch('/api/admin/categories');
const categories = computed<any[]>(() => data.value?.categories ?? []);

const editingId = ref<number | null>(null);
const saving = ref(false);
const message = ref('');
const error = ref('');
const form = reactive<any>({ namaKategori: '', slug: '', deskripsi: '', icon: '', urutan: 0, isActive: true });

function resetForm() {
  editingId.value = null;
  Object.assign(form, { namaKategori: '', slug: '', deskripsi: '', icon: '', urutan: 0, isActive: true });
}

function edit(item: any) {
  editingId.value = item.categoryId;
  Object.assign(form, {
    namaKategori: item.namaKategori,
    slug: item.slug,
    deskripsi: item.deskripsi ?? '',
    icon: item.icon ?? '',
    urutan: item.urutan,
    isActive: item.isActive,
  });
}

async function save() {
  saving.value = true;
  message.value = '';
  error.value = '';
  try {
    if (editingId.value) {
      await useApi()(`/admin/categories/${editingId.value}`, { method: 'PATCH', body: form });
      message.value = 'Kategori diperbarui.';
    } else {
      await useApi()('/admin/categories', { method: 'POST', body: form });
      message.value = 'Kategori ditambahkan.';
    }
    resetForm();
    await refresh();
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal menyimpan kategori.';
  } finally {
    saving.value = false;
  }
}

async function remove(id: number) {
  if (!confirm('Hapus kategori ini?')) return;
  try {
    await useApi()(`/admin/categories/${id}`, { method: 'DELETE' });
    await refresh();
  } catch (err: any) {
    alert(err?.data?.error || 'Gagal menghapus kategori.');
  }
}
</script>
