<template>
  <div class="container" style="padding: 80px 20px; text-align: center">
    <h1 style="font-size: 3rem; color: var(--gold)">{{ error.statusCode }}</h1>
    <p style="margin: 16px 0">{{ error.statusMessage || 'Terjadi kesalahan' }}</p>
    <NuxtLink to="/" class="btn">Kembali ke Beranda</NuxtLink>
  </div>
</template>

<script setup lang="ts">
defineProps<{ error: { statusCode: number; statusMessage?: string } }>();
</script>
