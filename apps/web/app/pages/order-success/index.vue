<template>
  <section class="section">
    <div class="container" style="max-width: 640px; text-align: center; padding: 80px 20px">
      <div class="success-icon"><i class="fas fa-receipt"></i></div>
      <h1>Kode Pesanan Diperlukan</h1>
      <p style="margin: 16px 0">Gunakan halaman lacak pesanan untuk melihat detail pesanan.</p>
      <NuxtLink to="/tracking" class="btn btn-gold">Lacak Pesanan</NuxtLink>
    </div>
  </section>
</template>

<script setup lang="ts">
const route = useRoute();
const code = typeof route.query.code === 'string' ? route.query.code : '';

if (code) {
  await navigateTo(`/order-success/${encodeURIComponent(code)}`, { replace: true });
}

useSeoMeta({ title: 'Pesanan Berhasil - Lumiere Parfum' });
</script>
