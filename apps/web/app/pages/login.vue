<template>
  <section class="auth-body">
    <div class="auth-section">
      <div class="auth-card">
        <div class="auth-header">
          <NuxtLink to="/" class="auth-logo">LUMIERE</NuxtLink>
          <h2>Masuk</h2>
          <p>Selamat datang kembali.</p>
        </div>

        <div v-if="error" class="auth-error"><i class="fas fa-exclamation-circle"></i> {{ error }}</div>

        <form class="auth-form" @submit.prevent="submit">
          <div class="form-group">
            <label>Email</label>
            <div class="auth-input-wrap">
              <i class="fas fa-envelope"></i>
              <input v-model="email" type="email" required />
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

          <div class="auth-options">
            <NuxtLink to="/forgot-password">Lupa password?</NuxtLink>
          </div>

          <button type="submit" class="btn btn-auth" :disabled="loading">
            {{ loading ? 'Memproses...' : 'Masuk' }}
          </button>
        </form>

        <div class="auth-footer">
          Belum punya akun? <NuxtLink to="/register">Daftar sekarang</NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const route = useRoute();
const auth = useAuth();
const email = ref('');
const password = ref('');
const showPassword = ref(false);
const loading = ref(false);
const error = ref('');

function targetUrl() {
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '';
  if (redirect) return redirect;
  return auth.user.value?.role === 'admin' ? '/admin' : '/user/dashboard';
}

await auth.refresh();
if (auth.user.value) {
  await navigateTo(targetUrl());
}

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    await auth.login(email.value, password.value);
    await navigateTo(targetUrl());
  } catch (err: any) {
    error.value = err?.data?.error || err?.message || 'Email atau password salah.';
  } finally {
    loading.value = false;
  }
}
</script>
