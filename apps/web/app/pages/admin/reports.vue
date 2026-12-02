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
      <button type="button" class="btn btn-outline" :disabled="exportingPdf" @click="exportPdf">
        {{ exportingPdf ? 'Menyiapkan...' : 'Export PDF' }}
      </button>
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
        <BarChart
          v-if="report"
          :labels="(report.harian ?? []).map((item: any) => `H${item.hari}`)"
          :values="(report.harian ?? []).map((item: any) => item.revenue)"
          :format-value="formatRupiah"
        />
        <p v-if="report && report.harian.length === 0" class="muted">Belum ada data.</p>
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

const exportingPdf = ref(false);

async function exportPdf() {
  if (!report.value) return;
  exportingPdf.value = true;
  try {
    const { jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');
    const doc = new jsPDF();
    const data = report.value;

    doc.setFontSize(16);
    doc.text('Laporan Penjualan', 14, 18);
    doc.setFontSize(10);
    doc.text(`${monthLabel(bulan.value)} ${tahun.value}`, 14, 25);

    doc.setFontSize(11);
    doc.text(`Revenue Selesai: ${formatRupiah(data.summary.revenue)}`, 14, 36);
    doc.text(`Total Pesanan: ${data.summary.totalOrder}`, 14, 42);
    doc.text(`Dibatalkan / Refund: ${data.summary.dibatalkan + data.summary.refund}`, 14, 48);
    doc.text(`Total Nilai: ${formatRupiah(data.summary.totalNilai)}`, 14, 54);

    autoTable(doc, {
      startY: 62,
      head: [['Hari', 'Pendapatan']],
      body: (data.harian ?? []).map((item: any) => [
        `Hari ${item.hari}`,
        formatRupiah(item.revenue),
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [201, 162, 39] },
    });

    const lastY = (doc as any).lastAutoTable?.finalY ?? 62;
    autoTable(doc, {
      startY: lastY + 10,
      head: [['Produk', 'Terjual', 'Pendapatan']],
      body: (data.produkTerlaris ?? []).map((item: any) => [
        item.namaProduk,
        String(item.totalTerjual),
        formatRupiah(item.pendapatan),
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [201, 162, 39] },
    });

    doc.save(`laporan-${bulan.value}-${tahun.value}.pdf`);
  } finally {
    exportingPdf.value = false;
  }
}

function monthLabel(month: number) {
  return new Date(Date.UTC(2000, month - 1, 1)).toLocaleString('id-ID', { month: 'long', timeZone: 'UTC' });
}

function applyFilter() {
  navigateTo({ query: { bulan: bulan.value, tahun: tahun.value } });
}
</script>
