<template>
  <div>
    <section class="page-hero" style="background: var(--black); color: #fff; padding: 80px 0; text-align: center">
      <div class="container">
        <h1 style="color: var(--gold); font-size: 2.5rem; letter-spacing: 3px">HUBUNGI KAMI</h1>
        <p style="color: #ccc; margin-top: 10px">Kami siap membantu Anda</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div style="display: grid; grid-template-columns: 1fr 1.4fr; gap: 60px; align-items: start">
          <div>
            <h2 style="margin-bottom: 30px">Informasi <span style="color: var(--gold)">Kontak</span></h2>
            <div v-for="contact in contacts" :key="contact.title" style="display: flex; gap: 16px; margin-bottom: 24px">
              <div style="width: 48px; height: 48px; background: var(--gold); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 1.1rem; flex-shrink: 0">
                <i :class="contact.icon"></i>
              </div>
              <div>
                <h4 style="margin-bottom: 4px">{{ contact.title }}</h4>
                <p style="color: #666">{{ contact.value }}</p>
              </div>
            </div>
          </div>

          <div style="background: #fff; border-radius: 16px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,.08)">
            <h2 style="margin-bottom: 24px">Kirim <span style="color: var(--gold)">Pesan</span></h2>
            <div v-if="sent" class="auth-success"><i class="fas fa-check-circle"></i> Pesan Anda berhasil dikirim.</div>
            <form @submit.prevent="sent = true">
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px">
                <div class="form-group">
                  <label>Nama Lengkap</label>
                  <input v-model="form.nama" type="text" required style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px" />
                </div>
                <div class="form-group">
                  <label>Email</label>
                  <input v-model="form.email" type="email" required style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px" />
                </div>
              </div>
              <div class="form-group" style="margin-top: 16px">
                <label>Subjek</label>
                <input v-model="form.subjek" type="text" required style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px" />
              </div>
              <div class="form-group" style="margin-top: 16px">
                <label>Pesan</label>
                <textarea v-model="form.pesan" rows="5" required style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px" />
              </div>
              <button type="submit" class="btn" style="width: 100%; margin-top: 16px">
                <i class="fas fa-paper-plane"></i> Kirim Pesan
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
useSeoMeta({ title: 'Hubungi Kami - Lumiere Parfum', description: 'Hubungi tim Lumiere Parfum.' });

const form = reactive({ nama: '', email: '', subjek: '', pesan: '' });
const sent = ref(false);

const { data } = await useAsyncData('public-settings', () =>
  useApi()<{ settings: Array<{ key: string; value: string }> }>('/settings/public')
);
const settings = computed(() => Object.fromEntries((data.value?.settings ?? []).map((item) => [item.key, item.value])));

const contacts = computed(() => [
  { icon: 'fas fa-map-marker-alt', title: 'Alamat', value: settings.value.store_address },
  { icon: 'fas fa-phone', title: 'Telepon', value: settings.value.store_phone },
  { icon: 'fas fa-envelope', title: 'Email', value: settings.value.store_email },
  { icon: 'fab fa-whatsapp', title: 'WhatsApp', value: settings.value.store_whatsapp },
]);
</script>
