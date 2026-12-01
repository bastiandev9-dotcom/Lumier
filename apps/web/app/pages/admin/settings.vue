<template>
  <div>
    <div class="content-header">
      <h2>Pengaturan Toko</h2>
      <p>Informasi toko dan metode pembayaran.</p>
    </div>

    <form class="admin-grid-2" @submit.prevent="save">
      <div class="admin-card">
        <div class="admin-card-header"><h3>Informasi Toko</h3></div>
        <div class="form-group" v-for="item in infoFields" :key="item.key">
          <label>{{ item.label }}</label>
          <input v-model="values[item.key]" type="text" />
        </div>
      </div>

      <div class="admin-card">
        <div class="admin-card-header"><h3>Pembayaran</h3></div>
        <div class="form-group" v-for="item in paymentFields" :key="item.key">
          <label>{{ item.label }}</label>
          <input v-model="values[item.key]" type="text" />
        </div>
      </div>

      <div style="grid-column: 1 / -1">
        <button type="submit" class="btn btn-save-admin" :disabled="saving">
          {{ saving ? 'Menyimpan...' : 'Simpan Pengaturan' }}
        </button>
        <p v-if="message" class="auth-success" style="margin-top: 14px">{{ message }}</p>
        <p v-if="error" class="auth-error" style="margin-top: 14px">{{ error }}</p>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' });

const { data, refresh } = await useFetch('/api/admin/settings');
const values = reactive<Record<string, string>>({});
const saving = ref(false);
const message = ref('');
const error = ref('');

const settings = computed<any[]>(() => data.value?.settings ?? []);
const infoKeys = ['store_name', 'store_email', 'store_phone', 'store_address', 'store_whatsapp', 'store_instagram'];
const paymentKeys = ['bank_bca', 'bank_bni', 'bank_mandiri', 'cod_fee'];

watch(
  settings,
  (items) => {
    for (const item of items) {
      values[item.key] = item.value;
    }
  },
  { immediate: true }
);

const infoFields = computed(() => settings.value.filter((item) => infoKeys.includes(item.key)));
const paymentFields = computed(() => settings.value.filter((item) => paymentKeys.includes(item.key)));

async function save() {
  saving.value = true;
  message.value = '';
  error.value = '';
  try {
    await useApi()('/admin/settings', { method: 'PUT', body: values });
    message.value = 'Pengaturan berhasil disimpan.';
    await refresh();
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal menyimpan pengaturan.';
  } finally {
    saving.value = false;
  }
}
</script>
