<template>
  <section class="section">
    <div class="container" style="text-align: center; padding: 80px 20px">
      <h1 style="color: var(--gold)">Halaman Sedang Dibangun</h1>
      <p style="margin: 16px 0">Rute ini akan diimplementasikan pada PR berikutnya.</p>
      <NuxtLink to="/" class="btn">Kembali ke Beranda</NuxtLink>
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{ slug: string[] }>();
</script>
