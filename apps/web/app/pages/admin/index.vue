<template>
  <div>
    <div class="content-header">
      <h2>Dashboard</h2>
      <p>Ringkasan performa toko Anda.</p>
    </div>

    <div class="admin-stat-grid">
      <div class="admin-stat-card stat-sales">
        <div class="stat-icon-wrap"><i class="fas fa-wallet"></i></div>
        <div>
          <h3>{{ formatRupiah(stats.revenue) }}</h3>
          <span>Revenue Selesai</span>
        </div>
      </div>
      <div class="admin-stat-card stat-orders">
        <div class="stat-icon-wrap"><i class="fas fa-shopping-bag"></i></div>
        <div>
          <h3>{{ stats.totalOrders }}</h3>
          <span>Total Pesanan</span>
        </div>
      </div>
      <div class="admin-stat-card stat-products">
        <div class="stat-icon-wrap"><i class="fas fa-box"></i></div>
        <div>
          <h3>{{ stats.activeProducts }}</h3>
          <span>Produk Aktif</span>
        </div>
      </div>
      <div class="admin-stat-card stat-users">
        <div class="stat-icon-wrap"><i class="fas fa-users"></i></div>
        <div>
          <h3>{{ stats.totalCustomers }}</h3>
          <span>Pelanggan</span>
        </div>
      </div>
    </div>

    <div class="admin-grid-2">
      <div class="admin-card">
        <div class="admin-card-header"><h3>Penjualan Bulanan</h3></div>
        <BarChart
          :labels="monthlySales.map((item) => item.label)"
          :values="monthlySales.map((item) => item.total)"
          :format-value="formatRupiah"
        />
      </div>

      <div class="admin-card">
        <div class="admin-card-header"><h3>Produk Terlaris</h3></div>
        <div class="table-responsive">
          <table class="admin-table">
            <thead>
              <tr><th>Produk</th><th>Terjual</th><th>Pendapatan</th></tr>
            </thead>
            <tbody>
              <tr v-for="product in bestSellers" :key="product.productId">
                <td>{{ product.namaProduk }}</td>
                <td>{{ product.totalTerjual }}</td>
                <td>{{ formatRupiah(product.pendapatan) }}</td>
              </tr>
              <tr v-if="bestSellers.length === 0">
                <td colspan="3" style="text-align: center">Belum ada data.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="admin-card">
      <div class="admin-card-header">
        <h3>Pesanan Terbaru</h3>
        <NuxtLink to="/admin/orders" class="admin-link">Lihat Semua</NuxtLink>
      </div>
      <div class="table-responsive">
        <table class="admin-table">
          <thead>
            <tr><th>Kode</th><th>Pelanggan</th><th>Total</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr v-for="order in recentOrders" :key="order.orderId">
              <td><NuxtLink :to="`/admin/orders/${order.orderId}`">{{ order.orderCode }}</NuxtLink></td>
              <td>{{ order.namaPelanggan }}</td>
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

definePageMeta({ layout: 'admin', middleware: 'admin' });

const { data } = await useFetch('/api/admin/dashboard');
const stats = computed<any>(() => data.value?.stats ?? { revenue: 0, totalOrders: 0, activeProducts: 0, totalCustomers: 0 });
const monthlySales = computed<any[]>(() => data.value?.monthlySales ?? []);
const bestSellers = computed<any[]>(() => data.value?.bestSellers ?? []);
const recentOrders = computed<any[]>(() => data.value?.recentOrders ?? []);
</script>
