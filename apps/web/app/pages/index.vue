<template>
  <div>
    <section class="hero">
      <div class="container">
        <div class="hero-content">
          <h1>Koleksi Parfum <span>Terbaru 2026</span></h1>
          <p>
            Temukan aroma signature Anda dari koleksi parfum eksklusif pilihan. Diskon spesial
            untuk pembelian pertama.
          </p>
          <div class="hero-buttons">
            <NuxtLink to="/products" class="btn">Lihat Katalog</NuxtLink>
            <NuxtLink to="/products?sort=terlaris" class="btn btn-outline">Best Seller</NuxtLink>
          </div>
        </div>
        <div class="hero-image">
          <img :src="imageUrl('assets/images/products/wanita.webp')" alt="Koleksi Parfum Terbaru" />
        </div>
      </div>
    </section>

    <section class="section best-seller" id="best-seller">
      <div class="container">
        <h2 class="section-title">Koleksi Unggulan</h2>
        <p class="section-subtitle">Parfum best seller pilihan pelanggan kami</p>

        <div class="product-grid">
          <div v-for="product in bestSellers" :key="product.productId" class="product-card">
            <div class="product-image">
              <span v-if="product.isBestSeller" class="badge">Best Seller</span>
              <img :src="imageUrl(product.gambarUtama)" :alt="product.namaProduk" />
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
        </div>

        <div style="text-align: center; margin-top: 40px">
          <NuxtLink to="/products" class="btn">Lihat Semua Produk</NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { formatRupiah } from '@lumier/shared';

const { data: bestData } = await useFetch('/api/products', {
  query: { bestSeller: true, limit: 4 },
});

const bestSellers = computed<any[]>(() => bestData.value?.products ?? []);
</script>
