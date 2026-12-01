<template>
  <div class="product-card">
    <div class="product-image">
      <span v-if="product.isBestSeller" class="badge">Best Seller</span>
      <img :src="imageUrl(product.gambarUtama)" :alt="product.namaProduk" loading="lazy" />
      <div class="product-overlay">
        <NuxtLink :to="`/products/${encodeURIComponent(product.slug)}`" class="overlay-btn">
          <i class="fas fa-eye"></i>
        </NuxtLink>
      </div>
    </div>
    <div class="product-info">
      <p class="brand">{{ product.brand?.namaBrand }}</p>
      <h3>
        <NuxtLink :to="`/products/${encodeURIComponent(product.slug)}`">
          {{ product.namaProduk }}
        </NuxtLink>
      </h3>
      <p class="price">
        <span v-if="product.hargaDiskon" class="price-original">
          {{ formatRupiah(product.harga) }}
        </span>
        {{ formatRupiah(product.hargaEfektif) }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatRupiah } from '@lumier/shared';

defineProps<{ product: any }>();
</script>
