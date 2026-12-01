<template>
  <section class="section">
    <div class="container">
      <div class="content-header">
        <h2>Wishlist Saya</h2>
        <p>Produk yang Anda simpan untuk dibeli nanti.</p>
      </div>

      <div v-if="items.length" class="product-grid">
        <div v-for="item in items" :key="item.wishlistId" class="product-card">
          <div class="product-image">
            <img :src="imageUrl(item.product.gambarUtama)" :alt="item.product.namaProduk" />
            <div class="product-overlay">
              <NuxtLink :to="`/products/${encodeURIComponent(item.product.slug)}`" class="overlay-btn">
                <i class="fas fa-eye"></i>
              </NuxtLink>
              <button type="button" class="overlay-btn" @click="remove(item.product.productId)">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </div>
          <div class="product-info">
            <p class="brand">{{ item.product.brand?.namaBrand }}</p>
            <h3>
              <NuxtLink :to="`/products/${encodeURIComponent(item.product.slug)}`">
                {{ item.product.namaProduk }}
              </NuxtLink>
            </h3>
            <p class="price">{{ formatRupiah(item.product.harga ?? item.product.hargaEfektif) }}</p>
            <button type="button" class="btn btn-outline" @click="addToCart(item.product)">
              Tambah ke Keranjang
            </button>
          </div>
        </div>
      </div>

      <div v-else class="empty-state">
        <i class="fas fa-heart"></i>
        <h3>Wishlist masih kosong</h3>
        <p>Simpan produk favoritmu untuk dibeli nanti.</p>
        <NuxtLink to="/products" class="btn" style="margin-top: 16px">Lihat Katalog</NuxtLink>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { formatRupiah } from '@lumier/shared';

definePageMeta({ middleware: 'auth' });

const { items, refresh, remove } = useWishlist();
const cart = useCart();

await refresh();
await cart.refresh();

async function addToCart(product: any) {
  try {
    await cart.addItem({ productId: product.productId, qty: 1 });
  } catch (error: any) {
    alert(error?.data?.error || 'Gagal menambahkan ke keranjang.');
  }
}
</script>
