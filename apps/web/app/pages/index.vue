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

        <div v-if="bestSellers.length" class="product-grid">
          <ProductCard v-for="product in bestSellers" :key="product.productId" :product="product" />
        </div>
        <p v-else class="empty-state">Belum ada produk best seller.</p>

        <div style="text-align: center; margin-top: 40px">
          <NuxtLink to="/products" class="btn">Lihat Semua Produk</NuxtLink>
        </div>
      </div>
    </section>

    <section class="section new-arrival">
      <div class="container">
        <h2 class="section-title">New Arrival</h2>
        <p class="section-subtitle">Aroma baru yang baru saja hadir</p>

        <div v-if="newArrivals.length" class="product-grid">
          <ProductCard v-for="product in newArrivals" :key="product.productId" :product="product" />
        </div>
        <p v-else class="empty-state">Belum ada produk baru.</p>
      </div>
    </section>

    <section class="section categories">
      <div class="container">
        <h2 class="section-title">Kategori Parfum</h2>
        <p class="section-subtitle">Pilih kategori sesuai kebutuhan Anda</p>

        <div class="category-grid">
          <NuxtLink
            v-for="(category, index) in categories"
            :key="category.categoryId"
            :to="{ path: '/products', query: { kategori: category.slug } }"
            class="category-card"
          >
            <img :src="imageUrl(categoryImages[index % categoryImages.length])" :alt="category.namaKategori" />
            <div class="category-overlay">
              <h3>{{ category.namaKategori }}</h3>
              <p>Lihat koleksi {{ category.namaKategori.toLowerCase() }}</p>
            </div>
          </NuxtLink>
        </div>
      </div>
    </section>

    <section class="newsletter">
      <div class="container">
        <h2>Temukan Aroma Signature Anda</h2>
        <p>Jelajahi koleksi parfum premium dan temukan aroma yang paling mewakili Anda.</p>
        <NuxtLink to="/products" class="btn">Mulai Belanja</NuxtLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
useSeoMeta({
  title: 'Lumiere Parfum - Toko Parfum Premium',
  description: 'Koleksi parfum premium original, best seller, dan new arrival di Lumiere Parfum.',
});

const { data: bestData } = await useFetch('/api/products', {
  query: { bestSeller: true, limit: 4 },
});
const { data: newData } = await useFetch('/api/products', {
  query: { newArrival: true, limit: 4 },
});
const { data: categoryData } = await useFetch('/api/categories');

const bestSellers = computed<any[]>(() => bestData.value?.products ?? []);
const newArrivals = computed<any[]>(() => newData.value?.products ?? []);
const categories = computed<any[]>(() => categoryData.value?.categories ?? []);

const categoryImages = [
  'assets/images/products/sauvage-removebg-preview.webp',
  'assets/images/products/wanita.webp',
  'assets/images/products/one_essence-removebg-preview.webp',
];
</script>
