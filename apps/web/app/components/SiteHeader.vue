<template>
  <header class="site-header">
    <div class="container">
      <NuxtLink to="/" class="logo">LUMIERE</NuxtLink>

      <ul class="nav-menu">
        <li><NuxtLink to="/">Beranda</NuxtLink></li>
        <li><NuxtLink to="/products">Katalog</NuxtLink></li>
        <li><NuxtLink to="/faq">FAQ</NuxtLink></li>
        <li><NuxtLink to="/contact">Kontak</NuxtLink></li>
        <li><NuxtLink to="/about">Tentang</NuxtLink></li>
      </ul>

      <div class="nav-icons">
        <NuxtLink to="/cart" title="Keranjang">
          <i class="fas fa-shopping-bag"></i>
          <span v-if="cartState.totalItems > 0" class="cart-count">{{ cartState.totalItems }}</span>
        </NuxtLink>

        <template v-if="user">
          <NuxtLink v-if="user.role === 'admin'" to="/admin" title="Admin Panel">
            <i class="fas fa-cog"></i>
          </NuxtLink>
          <NuxtLink v-else to="/user/dashboard" title="Akun Saya">
            <i class="fas fa-user"></i>
          </NuxtLink>
          <a href="#" title="Keluar" @click.prevent="logout">
            <i class="fas fa-sign-out-alt"></i>
          </a>
        </template>
        <NuxtLink v-else to="/login" title="Masuk">
          <i class="fas fa-user"></i>
        </NuxtLink>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
const { user, refresh: refreshAuth, logout: logoutUser } = useAuth();
const { cart: cartState, refresh: refreshCart } = useCart();

await Promise.all([refreshAuth(), refreshCart()]);

async function logout() {
  await logoutUser();
  await navigateTo('/');
}
</script>
