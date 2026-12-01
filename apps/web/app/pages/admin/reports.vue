<template>
  <div>
    <div class="content-header">
      <h2>Laporan Penjualan</h2>
      <p>Ringkasan penjualan per bulan.</p>
    </div>

    <form class="admin-toolbar" @submit.prevent="applyFilter">
      <select v-model.number="bulan">
        <option v-for="m in 12" :key="m" :value="m">{{ monthLabel(m) }}</option>
      </select>
      <input v-model.number="tahun" type="number" min="2000" max="2999" />
      <button type="submit" class="btn">Filter</button>
      <a class="btn btn-outline" :href="`/api/admin/reports/export.csv?bulan=${bulan}&tahun=${tahun}`" target="_blank">
        Export CSV
      </a>
    </form>

    <div v-if="report" class="admin-stat-grid">
      <div class="admin-stat-card stat-sales">
        <div class="stat-icon-wrap"><i class="fas fa-wallet"></i></div>
        <div><h3>{{ formatRupiah(report.summary.revenue) }}</h3><span>Revenue Selesai</span></div>
      </div>
      <div class="admin-stat-card stat-orders">
        <div class="stat-icon-wrap"><i class="fas fa-shopping-bag"></i></div>
        <div><h3>{{ report.summary.totalOrder }}</h3><span>Total Pesanan</span></div>
      </div>
      <div class="admin-stat-card stat-products">
        <div class="stat-icon-wrap"><i class="fas fa-times-circle"></i></div>
        <div><h3>{{ report.summary.dibatalkan + report.summary.refund }}</h3><span>Dibatalkan / Refund</span></div>
      </div>
      <div class="admin-stat-card stat-users">
        <div class="stat-icon-wrap"><i class="fas fa-chart-line"></i></div>
        <div><h3>{{ formatRupiah(report.summary.totalNilai) }}</h3><span>Total Nilai</span></div>
      </div>
    </div>

    <div class="admin-grid-2" style="margin-top: 24px">
      <div class="admin-card">
        <div class="admin-card-header"><h3>Grafik Harian</h3></div>
        <div class="monthly-chart">
          <div v-for="item in report?.harian ?? []" :key="item.hari" class="chart-bar">
            <span class="bar-label">H{{ item.hari }}</span>
            <div class="bar-track">
              <div class="bar-fill" :style="{ width: `${barWidth(item.revenue)}%` }" />
            </div>
            <span class="bar-value">{{ formatRupiah(item.revenue) }}</span>
          </div>
          <p v-if="report && report.harian.length === 0" class="muted">Belum ada data.</p>
        </div>
      </div>

      <div class="admin-card">
        <div class="admin-card-header"><h3>Produk Terlaris</h3></div>
        <div class="table-responsive">
          <table class="admin-table">
            <thead>
              <tr><th>Produk</th><th>Terjual</th><th>Pendapatan</th></tr>
            </thead>
            <tbody>
              <tr v-for="item in report?.produkTerlaris ?? []" :key="item.productId">
                <td>{{ item.namaProduk }}</td>
                <td>{{ item.totalTerjual }}</td>
                <td>{{ formatRupiah(item.pendapatan) }}</td>
              </tr>
              <tr v-if="report && report.produkTerlaris.length === 0">
                <td colspan="3" style="text-align: center">Belum ada data.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatRupiah } from '@lumier/shared';

definePageMeta({ layout: 'admin', middleware: 'admin' });

const route = useRoute();
const bulan = ref<number>(Number(route.query.bulan) || new Date().getUTCMonth() + 1);
const tahun = ref<number>(Number(route.query.tahun) || new Date().getUTCFullYear());

const query = computed(() => ({ bulan: bulan.value, tahun: tahun.value }));
const { data } = await useFetch('/api/admin/reports', { query });
const report = computed<any>(() => data.value ?? null);

const maxRevenue = computed(() => Math.max(...(report.value?.harian ?? []).map((item: any) => item.revenue), 1));
function barWidth(value: number) {
  return Math.round((value / maxRevenue.value) * 100);
}

function monthLabel(month: number) {
  return new Date(Date.UTC(2000, month - 1, 1)).toLocaleString('id-ID', { month: 'long', timeZone: 'UTC' });
}

function applyFilter() {
  navigateTo({ query: { bulan: bulan.value, tahun: tahun.value } });
}
</script>
