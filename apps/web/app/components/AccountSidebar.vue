<template>
  <aside class="user-sidebar">
    <div class="user-profile-mini">
      <div class="mini-avatar">{{ initials }}</div>
      <div class="mini-info">
        <h4>{{ auth.user.value?.name || auth.user.value?.email || 'Akun' }}</h4>
        <span>{{ auth.user.value?.email }}</span>
      </div>
    </div>

    <nav class="user-nav">
      <NuxtLink to="/account" exact-active-class="active">
        <i class="fas fa-th-large"></i> Dashboard
      </NuxtLink>
      <NuxtLink to="/account/orders" active-class="active">
        <i class="fas fa-shopping-bag"></i> Pesanan Saya
      </NuxtLink>
      <NuxtLink to="/user/wishlist" active-class="active">
        <i class="fas fa-heart"></i> Wishlist
      </NuxtLink>
      <NuxtLink to="/account/addresses" active-class="active">
        <i class="fas fa-map-marker-alt"></i> Alamat
      </NuxtLink>
      <NuxtLink to="/account/profile" active-class="active">
        <i class="fas fa-user"></i> Profil
      </NuxtLink>
    </nav>
  </aside>
</template>

<script setup lang="ts">
const auth = useAuth();
const initials = computed(() => {
  const name = auth.user.value?.name || auth.user.value?.email || 'A';
  return name.slice(0, 2).toUpperCase();
});
</script>
