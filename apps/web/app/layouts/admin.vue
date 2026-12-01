<template>
  <div class="admin-body">
    <aside class="admin-sidebar">
      <div class="admin-brand">
        <i class="fas fa-gem"></i>
        <span>LUMIERE</span>
      </div>

      <nav class="admin-nav">
        <NuxtLink to="/admin" exact-active-class="active">
          <i class="fas fa-th-large"></i> Dashboard
        </NuxtLink>
        <NuxtLink to="/admin/orders" active-class="active">
          <i class="fas fa-shopping-bag"></i> Pesanan
        </NuxtLink>
        <NuxtLink to="/admin/products" active-class="active">
          <i class="fas fa-box"></i> Produk
        </NuxtLink>
        <NuxtLink to="/admin/categories" active-class="active">
          <i class="fas fa-tags"></i> Kategori
        </NuxtLink>
        <NuxtLink to="/admin/brands" active-class="active">
          <i class="fas fa-copyright"></i> Brand
        </NuxtLink>
        <NuxtLink to="/admin/users" active-class="active">
          <i class="fas fa-users"></i> User
        </NuxtLink>
        <NuxtLink to="/admin/payments" active-class="active">
          <i class="fas fa-credit-card"></i> Pembayaran
        </NuxtLink>
        <NuxtLink to="/admin/reports" active-class="active">
          <i class="fas fa-chart-line"></i> Laporan
        </NuxtLink>
        <NuxtLink to="/admin/uploads" active-class="active">
          <i class="fas fa-images"></i> Upload
        </NuxtLink>
        <NuxtLink to="/admin/settings" active-class="active">
          <i class="fas fa-cog"></i> Pengaturan
        </NuxtLink>
      </nav>

      <div class="admin-sidebar-footer">
        <NuxtLink to="/"><i class="fas fa-external-link-alt"></i> Lihat Toko</NuxtLink>
        <a href="#" @click.prevent="logout"><i class="fas fa-sign-out-alt"></i> Keluar</a>
      </div>
    </aside>

    <main class="admin-main">
      <div class="admin-header">
        <h1>Panel Admin</h1>
        <div class="admin-user">
          <span>{{ auth.user.value?.name || auth.user.value?.email }}</span>
          <div class="admin-avatar">
            {{ (auth.user.value?.name || auth.user.value?.email || 'A').slice(0, 1).toUpperCase() }}
          </div>
        </div>
      </div>

      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
const auth = useAuth();

async function logout() {
  await auth.logout();
  await navigateTo('/');
}
</script>
