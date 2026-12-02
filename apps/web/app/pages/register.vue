<template>
  <section class="auth-body">
    <div class="auth-section">
      <div class="auth-card">
        <div class="auth-header">
          <NuxtLink to="/" class="auth-logo">LUMIERE</NuxtLink>
          <h2>Buat Akun</h2>
          <p>Daftar untuk mulai belanja.</p>
        </div>

        <div v-if="error" class="auth-error"><i class="fas fa-exclamation-circle"></i> {{ error }}</div>

        <form class="auth-form" @submit.prevent="submit">
          <div class="form-group">
            <label>Nama Lengkap</label>
            <div class="auth-input-wrap">
              <i class="fas fa-user"></i>
              <input v-model="nama" type="text" required />
            </div>
          </div>

          <div class="form-group">
            <label>Email</label>
            <div class="auth-input-wrap">
              <i class="fas fa-envelope"></i>
              <input v-model="email" type="email" required />
            </div>
          </div>

          <div class="form-group">
            <label>Nomor Telepon</label>
            <div class="auth-input-wrap">
              <i class="fas fa-phone"></i>
              <input v-model="telepon" type="tel" />
            </div>
          </div>

          <div class="form-group">
            <label>Password</label>
            <div class="auth-input-wrap">
              <i class="fas fa-lock"></i>
              <input v-model="password" :type="showPassword ? 'text' : 'password'" required />
              <i
                class="fas toggle-pass"
                :class="showPassword ? 'fa-eye-slash' : 'fa-eye'"
                @click="showPassword = !showPassword"
              />
            </div>
          </div>

          <button type="submit" class="btn btn-auth" :disabled="loading">
            {{ loading ? 'Memproses...' : 'Daftar' }}
          </button>
        </form>

        <div class="auth-footer">
          Sudah punya akun? <NuxtLink to="/login">Masuk</NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const nama = ref('');
const email = ref('');
const telepon = ref('');
const password = ref('');
const showPassword = ref(false);
const loading = ref(false);
const error = ref('');

async function submit() {
  loading.value = true;
  error.value = '';
  if (password.value.length < 6) {
    error.value = 'Password minimal 6 karakter.';
    loading.value = false;
    return;
  }
  try {
    await useApi()('/auth/register', {
      method: 'POST',
      body: { nama: nama.value, email: email.value, telepon: telepon.value, password: password.value },
    });
    await navigateTo('/login?registered=1');
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal mendaftar.';
  } finally {
    loading.value = false;
  }
}
</script>
