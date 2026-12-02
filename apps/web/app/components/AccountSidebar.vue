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
      <NuxtLink to="/user/dashboard" exact-active-class="active">
        <i class="fas fa-th-large"></i> Dashboard
      </NuxtLink>
      <NuxtLink to="/user/orders" active-class="active">
        <i class="fas fa-shopping-bag"></i> Pesanan Saya
      </NuxtLink>
      <NuxtLink to="/user/wishlist" active-class="active">
        <i class="fas fa-heart"></i> Wishlist
      </NuxtLink>
      <NuxtLink to="/user/addresses" active-class="active">
        <i class="fas fa-map-marker-alt"></i> Alamat
      </NuxtLink>
      <NuxtLink to="/user/profile" active-class="active">
        <i class="fas fa-user"></i> Profil
      </NuxtLink>
      <NuxtLink to="/user/change-password" active-class="active">
        <i class="fas fa-lock"></i> Ganti Password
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
