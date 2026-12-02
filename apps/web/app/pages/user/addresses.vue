<template>
  <div>
    <div class="content-header">
      <h2>Alamat Saya</h2>
      <p>Kelola alamat pengiriman untuk checkout.</p>
    </div>

    <div class="admin-grid-2">
      <div class="admin-card">
        <div class="admin-card-header">
          <h3>{{ editingId ? 'Edit Alamat' : 'Tambah Alamat' }}</h3>
        </div>
        <form class="admin-form" @submit.prevent="save">
          <div class="form-row">
            <div class="form-group">
              <label>Label</label>
              <input v-model="form.label" type="text" placeholder="Rumah / Kantor" />
            </div>
            <div class="form-group">
              <label>Nama Penerima</label>
              <input v-model="form.namaPenerima" type="text" required />
            </div>
          </div>
          <div class="form-group">
            <label>Telepon</label>
            <input v-model="form.telepon" type="tel" required />
          </div>
          <div class="form-group">
            <label>Alamat Lengkap</label>
            <textarea v-model="form.alamatLengkap" rows="3" required />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Kota</label>
              <input v-model="form.kota" type="text" required />
            </div>
            <div class="form-group">
              <label>Kode Pos</label>
              <input v-model="form.kodepos" type="text" required />
            </div>
          </div>
          <div class="form-group">
            <label>Kecamatan</label>
            <input v-model="form.kecamatan" type="text" />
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
        <div class="admin-card-header"><h3>Daftar Alamat</h3></div>
        <div class="table-responsive">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Label</th>
                <th>Penerima</th>
                <th>Kota</th>
                <th>Default</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="address in addresses" :key="address.addressId">
                <td><strong>{{ address.label }}</strong></td>
                <td>{{ address.namaPenerima }}<br /><small>{{ address.telepon }}</small></td>
                <td>{{ address.kota }}</td>
                <td>
                  <span v-if="address.isDefault" class="badge-default">Utama</span>
                  <button
                    v-else
                    type="button"
                    class="btn btn-outline"
                    @click="makeDefault(address.addressId)"
                  >
                    Jadikan Default
                  </button>
                </td>
                <td>
                  <button type="button" class="btn-icon btn-edit" @click="editAddress(address)">
                    <i class="fas fa-pen"></i>
                  </button>
                  <button type="button" class="btn-icon btn-delete" @click="removeAddress(address.addressId)">
                    <i class="fas fa-trash"></i>
                  </button>
                </td>
              </tr>
              <tr v-if="addresses.length === 0">
                <td colspan="5" style="text-align: center">Belum ada alamat.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'account', middleware: 'auth' });

const { data, refresh } = await useFetch('/api/addresses');
const addresses = computed<any[]>(() => data.value?.addresses ?? []);

const editingId = ref<number | null>(null);
const saving = ref(false);
const message = ref('');
const error = ref('');
const form = reactive({
  label: 'Rumah',
  namaPenerima: '',
  telepon: '',
  alamatLengkap: '',
  kota: '',
  kecamatan: '',
  kodepos: '',
});

function resetForm() {
  editingId.value = null;
  Object.assign(form, {
    label: 'Rumah',
    namaPenerima: '',
    telepon: '',
    alamatLengkap: '',
    kota: '',
    kecamatan: '',
    kodepos: '',
  });
}

function editAddress(address: any) {
  editingId.value = address.addressId;
  Object.assign(form, {
    label: address.label,
    namaPenerima: address.namaPenerima,
    telepon: address.telepon,
    alamatLengkap: address.alamatLengkap,
    kota: address.kota,
    kecamatan: address.kecamatan ?? '',
    kodepos: address.kodepos,
  });
}

async function save() {
  saving.value = true;
  message.value = '';
  error.value = '';
  try {
    if (editingId.value) {
      await useApi()(`/addresses/${editingId.value}`, { method: 'PATCH', body: form });
      message.value = 'Alamat berhasil diperbarui.';
    } else {
      await useApi()('/addresses', { method: 'POST', body: form });
      message.value = 'Alamat berhasil ditambahkan.';
    }
    resetForm();
    await refresh();
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal menyimpan alamat.';
  } finally {
    saving.value = false;
  }
}

async function removeAddress(id: number) {
  if (!confirm('Hapus alamat ini?')) return;
  await useApi()(`/addresses/${id}`, { method: 'DELETE' });
  await refresh();
}

async function makeDefault(id: number) {
  await useApi()(`/addresses/${id}/default`, { method: 'POST' });
  await refresh();
}
</script>
