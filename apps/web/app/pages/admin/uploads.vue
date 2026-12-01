<template>
  <div>
    <div class="content-header">
      <h2>Upload Gambar</h2>
      <p>Upload gambar produk, lalu salin path untuk dipakai di produk.</p>
    </div>

    <div class="admin-card">
      <div class="admin-card-header"><h3>Upload Baru</h3></div>
      <input type="file" multiple accept="image/jpeg,image/png,image/webp" @change="upload" />
      <p v-if="uploadMessage" class="auth-success" style="margin-top: 14px">{{ uploadMessage }}</p>
      <p v-if="uploadError" class="auth-error" style="margin-top: 14px">{{ uploadError }}</p>
    </div>

    <div class="admin-card" style="margin-top: 24px">
      <div class="admin-card-header"><h3>Gambar Tersedia ({{ files.length }})</h3></div>
      <div class="upload-grid">
        <div v-for="file in files" :key="file.path" class="upload-thumb">
          <img :src="imageUrl(file.path)" :alt="file.filename" />
          <p>{{ file.filename }}</p>
          <code>{{ file.path }}</code>
          <button
            type="button"
            class="btn btn-outline"
            style="margin: 6px"
            @click="copyPath(file.path)"
          >
            Salin Path
          </button>
        </div>
        <div v-if="files.length === 0" class="empty-state">Belum ada gambar.</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' });

const { data, refresh } = await useFetch('/api/admin/uploads');
const files = computed<any[]>(() => data.value?.files ?? []);
const uploadMessage = ref('');
const uploadError = ref('');

async function upload(event: Event) {
  const input = event.target as HTMLInputElement;
  const selected = input.files;
  if (!selected || selected.length === 0) return;
  const formData = new FormData();
  Array.from(selected).forEach((file) => formData.append('files', file));
  uploadMessage.value = '';
  uploadError.value = '';
  try {
    const result: any = await useApi()('/admin/uploads', { method: 'POST', body: formData });
    uploadMessage.value = `${result.files.length} gambar berhasil diupload.`;
    input.value = '';
    await refresh();
  } catch (error: any) {
    uploadError.value = error?.data?.error || 'Gagal upload gambar.';
  }
}

async function copyPath(path: string) {
  await navigator.clipboard.writeText(path);
  uploadMessage.value = `Path disalin: ${path}`;
}
</script>
