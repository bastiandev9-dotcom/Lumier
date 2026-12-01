<template>
  <div>
    <div class="content-header">
      <h2>Profil Saya</h2>
      <p>Perbarui informasi akun dan password.</p>
    </div>

    <div class="admin-grid-2">
      <div class="admin-card">
        <div class="admin-card-header"><h3>Informasi Akun</h3></div>
        <form class="admin-form" @submit.prevent="saveProfile">
          <div class="form-group">
            <label>Nama</label>
            <input v-model="profile.nama" type="text" required />
          </div>
          <div class="form-group">
            <label>Email</label>
            <input :value="auth.user.value?.email" type="email" disabled />
          </div>
          <div class="form-group">
            <label>Telepon</label>
            <input v-model="profile.telepon" type="tel" />
          </div>
          <div class="form-group">
            <label>Avatar URL</label>
            <input v-model="profile.avatar" type="text" />
          </div>
          <button type="submit" class="btn btn-save-admin" :disabled="savingProfile">
            {{ savingProfile ? 'Menyimpan...' : 'Simpan Profil' }}
          </button>
          <p v-if="profileMessage" class="auth-success" style="margin-top: 14px">{{ profileMessage }}</p>
          <p v-if="profileError" class="auth-error" style="margin-top: 14px">{{ profileError }}</p>
        </form>
      </div>

      <div class="admin-card">
        <div class="admin-card-header"><h3>Ganti Password</h3></div>
        <form class="admin-form" @submit.prevent="changePassword">
          <div class="form-group">
            <label>Password Lama</label>
            <input v-model="passwordForm.currentPassword" type="password" required />
          </div>
          <div class="form-group">
            <label>Password Baru</label>
            <input v-model="passwordForm.newPassword" type="password" required />
          </div>
          <button type="submit" class="btn btn-save-admin" :disabled="savingPassword">
            {{ savingPassword ? 'Menyimpan...' : 'Ganti Password' }}
          </button>
          <p v-if="passwordMessage" class="auth-success" style="margin-top: 14px">{{ passwordMessage }}</p>
          <p v-if="passwordError" class="auth-error" style="margin-top: 14px">{{ passwordError }}</p>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'account', middleware: 'auth' });

const auth = useAuth();
const profile = reactive({
  nama: auth.user.value?.name || '',
  telepon: auth.user.value?.telepon || '',
  avatar: auth.user.value?.avatar || '',
});
const savingProfile = ref(false);
const profileMessage = ref('');
const profileError = ref('');

const passwordForm = reactive({ currentPassword: '', newPassword: '' });
const savingPassword = ref(false);
const passwordMessage = ref('');
const passwordError = ref('');

async function saveProfile() {
  savingProfile.value = true;
  profileMessage.value = '';
  profileError.value = '';
  try {
    await useApi()('/auth/me', {
      method: 'PATCH',
      body: { nama: profile.nama, telepon: profile.telepon, avatar: profile.avatar },
    });
    await auth.refresh();
    profileMessage.value = 'Profil berhasil diperbarui.';
  } catch (error: any) {
    profileError.value = error?.data?.error || 'Gagal memperbarui profil.';
  } finally {
    savingProfile.value = false;
  }
}

async function changePassword() {
  savingPassword.value = true;
  passwordMessage.value = '';
  passwordError.value = '';
  try {
    await useApi()('/auth/change-password', { method: 'POST', body: passwordForm });
    passwordMessage.value = 'Password berhasil diubah.';
    passwordForm.currentPassword = '';
    passwordForm.newPassword = '';
  } catch (error: any) {
    passwordError.value = error?.data?.error || 'Gagal mengganti password.';
  } finally {
    savingPassword.value = false;
  }
}
</script>
