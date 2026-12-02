<template>
  <section class="auth-body">
    <div class="auth-section">
      <div class="auth-card">
        <div class="auth-header">
          <NuxtLink to="/" class="auth-logo">LUMIERE</NuxtLink>
          <h2>Lupa Password</h2>
          <p>Kami akan mengirim link reset ke email Anda.</p>
        </div>

        <div v-if="message" class="auth-success">{{ message }}</div>
        <div v-if="devLink" class="auth-success" style="margin-top: 8px">
          <a :href="devLink" style="color: var(--gold); text-decoration: underline">
            Buka link reset password (development)
          </a>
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
          <button type="submit" class="btn btn-auth" :disabled="loading">
            {{ loading ? 'Mengirim...' : 'Kirim Link Reset' }}
          </button>
        </form>

        <div class="auth-footer"><NuxtLink to="/login">Kembali ke login</NuxtLink></div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const email = ref('');
const message = ref('');
const devLink = ref('');
const error = ref('');
const loading = ref(false);

async function submit() {
  loading.value = true;
  error.value = '';
  message.value = '';
  devLink.value = '';
  try {
    const result: any = await useApi()('/auth/forgot-password', {
      method: 'POST',
      body: { email: email.value },
    });
    message.value = result.message || 'Jika email terdaftar, link reset telah dikirim.';
    devLink.value = result.devLink || '';
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal mengirim link reset.';
  } finally {
    loading.value = false;
  }
}
</script>
