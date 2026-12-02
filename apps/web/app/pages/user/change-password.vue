<template>
  <div>
    <div class="content-header">
      <h2>Ganti Password</h2>
      <p>Perbarui keamanan akun Anda.</p>
    </div>

    <div class="user-card" style="max-width: 480px">
      <div class="card-header"><h3>Ubah Password</h3></div>
      <form class="profile-form" @submit.prevent="submit">
        <div class="form-group">
          <label>Password Saat Ini</label>
          <input
            v-model="form.currentPassword"
            type="password"
            placeholder="Password lama"
            required
          />
        </div>
        <div class="form-group">
          <label>Password Baru</label>
          <input
            v-model="form.newPassword"
            type="password"
            placeholder="Minimal 6 karakter"
            required
          />
        </div>
        <div class="form-group">
          <label>Konfirmasi Password Baru</label>
          <input
            v-model="form.confirmPassword"
            type="password"
            placeholder="Ulangi password baru"
            required
          />
        </div>
        <button type="submit" class="btn btn-save" :disabled="saving">
          {{ saving ? 'Menyimpan...' : 'Update Password' }}
        </button>
        <p v-if="message" class="auth-success" style="margin-top: 14px">{{ message }}</p>
        <p v-if="error" class="auth-error" style="margin-top: 14px">{{ error }}</p>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'account', middleware: 'auth' });

const form = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
});
const saving = ref(false);
const message = ref('');
const error = ref('');

async function submit() {
  message.value = '';
  error.value = '';

  if (form.newPassword.length < 6) {
    error.value = 'Password baru minimal 6 karakter.';
    return;
  }
  if (form.newPassword !== form.confirmPassword) {
    error.value = 'Konfirmasi password tidak cocok.';
    return;
  }

  saving.value = true;
  try {
    await useApi()('/auth/change-password', {
      method: 'POST',
      body: {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      },
    });
    message.value = 'Password berhasil diubah.';
    form.currentPassword = '';
    form.newPassword = '';
    form.confirmPassword = '';
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal mengganti password.';
  } finally {
    saving.value = false;
  }
}
</script>
