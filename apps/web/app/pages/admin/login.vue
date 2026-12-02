<template>
  <section class="auth-body">
    <div class="auth-section">
      <div class="auth-card">
        <div class="auth-header">
          <div class="admin-login-badge"><i class="fas fa-shield-alt"></i> ADMIN</div>
          <NuxtLink to="/" class="auth-logo">LUMIERE</NuxtLink>
          <h2>Login Admin</h2>
          <p>Masuk ke panel administrasi.</p>
        </div>

        <div v-if="error" class="auth-error">
          <i class="fas fa-exclamation-circle"></i> {{ error }}
        </div>

        <form class="auth-form" @submit.prevent="submit">
          <div class="form-group">
            <label>Email</label>
            <div class="auth-input-wrap">
              <i class="fas fa-envelope"></i>
              <input v-model="email" type="email" autocomplete="username" required />
            </div>
          </div>

          <div class="form-group">
            <label>Password</label>
            <div class="auth-input-wrap">
              <i class="fas fa-lock"></i>
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                required
              />
              <i
                class="fas toggle-pass"
                :class="showPassword ? 'fa-eye-slash' : 'fa-eye'"
                @click="showPassword = !showPassword"
              />
            </div>
          </div>

          <button type="submit" class="btn btn-auth" :disabled="loading">
            {{ loading ? 'Memproses...' : 'Masuk sebagai Admin' }}
          </button>
        </form>

        <div class="auth-footer">
          <NuxtLink to="/">Kembali ke toko</NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
definePageMeta({ layout: false, middleware: 'admin' });

const auth = useAuth();
const route = useRoute();
const email = ref('');
const password = ref('');
const showPassword = ref(false);
const loading = ref(false);
const error = ref('');

function targetUrl() {
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '';
  return redirect.startsWith('/admin') ? redirect : '/admin';
}

await auth.refresh();
if (auth.user.value?.role === 'admin') {
  await navigateTo(targetUrl());
}

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    const csrf = await useApi()<{ csrfToken: string }>('/auth/csrf');
    const body = new URLSearchParams({
      csrfToken: csrf.csrfToken,
      email: email.value,
      password: password.value,
      redirect: 'false',
    });
    await useApi()('/auth/callback/credentials', {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    await auth.refresh();

    if (auth.user.value?.role !== 'admin') {
      await auth.logout();
      error.value = 'Akun ini bukan administrator.';
      return;
    }

    await navigateTo(targetUrl());
  } catch (err: any) {
    error.value = err?.data?.error || err?.message || 'Email atau password salah.';
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.admin-login-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--gold);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}
</style>
