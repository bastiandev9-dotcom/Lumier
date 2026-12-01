<template>
  <div>
    <div class="content-header">
      <h2>Halo, {{ auth.user.value?.name || 'Akun' }}</h2>
      <p>Kelola pesanan, alamat, dan preferensi akun Anda.</p>
    </div>

    <div class="stat-grid" style="grid-template-columns: repeat(3, 1fr)">
      <div class="admin-stat-card stat-orders">
        <div class="stat-icon-wrap"><i class="fas fa-shopping-bag"></i></div>
        <div>
          <h3>{{ orderTotal }}</h3>
          <span>Total Pesanan</span>
        </div>
      </div>
      <div class="admin-stat-card stat-products">
        <div class="stat-icon-wrap"><i class="fas fa-heart"></i></div>
        <div>
          <h3>{{ wishlistItems.length }}</h3>
          <span>Wishlist</span>
        </div>
      </div>
      <div class="admin-stat-card stat-sales">
        <div class="stat-icon-wrap"><i class="fas fa-map-marker-alt"></i></div>
        <div>
          <h3>{{ addressTotal }}</h3>
          <span>Alamat Tersimpan</span>
        </div>
      </div>
    </div>

    <div class="admin-card">
      <div class="admin-card-header">
        <h3>Pesanan Terbaru</h3>
        <NuxtLink to="/account/orders" class="admin-link">Lihat Semua</NuxtLink>
      </div>
      <div class="table-responsive">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Tanggal</th>
              <th>Total</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in recentOrders" :key="order.orderId">
              <td><NuxtLink :to="`/account/orders/${order.orderId}`">{{ order.orderCode }}</NuxtLink></td>
              <td>{{ new Date(order.createdAt).toLocaleDateString('id-ID') }}</td>
              <td>{{ formatRupiah(order.total) }}</td>
              <td><StatusBadge :status="order.status" /></td>
            </tr>
            <tr v-if="recentOrders.length === 0">
              <td colspan="4" style="text-align: center">Belum ada pesanan.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatRupiah } from '@lumier/shared';

definePageMeta({ layout: 'account', middleware: 'auth' });

const auth = useAuth();
const { items: wishlistItems, refresh: refreshWishlist } = useWishlist();

const { data: ordersData } = await useFetch('/api/orders', { query: { limit: 5 } });
const { data: addressesData } = await useFetch('/api/addresses');

const orderTotal = computed(() => ordersData.value?.pagination?.total ?? 0);
const addressTotal = computed(() => addressesData.value?.addresses?.length ?? 0);
const recentOrders = computed<any[]>(() => ordersData.value?.orders ?? []);

await refreshWishlist();
</script>
