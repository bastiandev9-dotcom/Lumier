<template>
  <section class="auth-body">
    <div class="auth-section">
      <div class="auth-card">
        <div class="auth-header">
          <NuxtLink to="/" class="auth-logo">LUMIERE</NuxtLink>
          <h2>Reset Password</h2>
          <p>Masukkan password baru Anda.</p>
        </div>

        <div v-if="message" class="auth-success">{{ message }}</div>
        <div v-if="error" class="auth-error"><i class="fas fa-exclamation-circle"></i> {{ error }}</div>

        <form class="auth-form" @submit.prevent="submit">
          <div class="form-group">
            <label>Password Baru</label>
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
            {{ loading ? 'Memproses...' : 'Reset Password' }}
          </button>
        </form>

        <div class="auth-footer"><NuxtLink to="/login">Kembali ke login</NuxtLink></div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const route = useRoute();
const password = ref('');
const showPassword = ref(false);
const message = ref('');
const error = ref('');
const loading = ref(false);

async function submit() {
  const token = typeof route.query.token === 'string' ? route.query.token : '';
  if (!token) {
    error.value = 'Token tidak valid.';
    return;
  }

  loading.value = true;
  error.value = '';
  message.value = '';
  try {
    const result: any = await useApi()('/auth/reset-password', {
      method: 'POST',
      body: { token, password: password.value },
    });
    message.value = result.message || 'Password berhasil diubah.';
    setTimeout(() => navigateTo('/login'), 1500);
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal mereset password.';
  } finally {
    loading.value = false;
  }
}
</script>
