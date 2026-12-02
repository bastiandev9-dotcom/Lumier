<template>
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <h3>LUMIERE PARFUM</h3>
          <p>
            Toko parfum premium dengan koleksi aroma eksklusif dari berbagai merek ternama.
            Produk 100% original dengan garansi kepuasan.
          </p>
          <p v-if="storeName" style="margin-top: 12px">
            <i class="fas fa-map-marker-alt"></i> {{ storeAddress }}
          </p>
          <p v-if="storePhone"><i class="fas fa-phone"></i> {{ storePhone }}</p>
          <p v-if="storeEmail"><i class="fas fa-envelope"></i> {{ storeEmail }}</p>
        </div>

        <div class="footer-links">
          <h4>Menu</h4>
          <ul>
            <li><NuxtLink to="/">Beranda</NuxtLink></li>
            <li><NuxtLink to="/products">Katalog</NuxtLink></li>
            <li><NuxtLink to="/about">Tentang Kami</NuxtLink></li>
            <li><NuxtLink to="/contact">Kontak</NuxtLink></li>
          </ul>
        </div>

        <div class="footer-links">
          <h4>Akun</h4>
          <ul>
            <li><NuxtLink to="/login">Login</NuxtLink></li>
            <li><NuxtLink to="/register">Register</NuxtLink></li>
            <li><NuxtLink to="/account/orders">Pesanan Saya</NuxtLink></li>
            <li><NuxtLink to="/user/wishlist">Wishlist</NuxtLink></li>
          </ul>
        </div>

        <div class="footer-links">
          <h4>Informasi</h4>
          <ul>
            <li><NuxtLink to="/faq">FAQ</NuxtLink></li>
            <li><NuxtLink to="/tracking">Lacak Pesanan</NuxtLink></li>
            <li><NuxtLink to="/terms">Syarat & Ketentuan</NuxtLink></li>
            <li><NuxtLink to="/privacy">Kebijakan Privasi</NuxtLink></li>
          </ul>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
const { data } = await useAsyncData('public-settings', () =>
  useApi()<{ settings: Array<{ key: string; value: string }> }>('/settings/public')
);

const settings = computed(() =>
  Object.fromEntries((data.value?.settings ?? []).map((item) => [item.key, item.value]))
);

const storeName = computed(() => settings.value.store_name || 'Lumiere Parfum');
const storeAddress = computed(() => settings.value.store_address || '');
const storePhone = computed(() => settings.value.store_phone || '');
const storeEmail = computed(() => settings.value.store_email || '');
</script>
