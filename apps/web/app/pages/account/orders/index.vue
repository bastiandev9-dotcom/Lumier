<template>
  <div>
    <div class="content-header">
      <h2>Pesanan Saya</h2>
      <p>Lacak status dan riwayat pesanan Anda.</p>
    </div>

    <div class="status-filter">
      <NuxtLink
        v-for="item in statusFilters"
        :key="item.value"
        :to="{ query: { ...route.query, status: item.value || undefined, page: 1 } }"
        class="filter-pill"
        :class="{ active: (route.query.status as string) === item.value }"
      >
        {{ item.label }}
      </NuxtLink>
    </div>

    <div class="admin-card">
      <div class="table-responsive">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Tanggal</th>
              <th>Total</th>
              <th>Status</th>
              <th>Pembayaran</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in orders" :key="order.orderId">
              <td><NuxtLink :to="`/account/orders/${order.orderId}`">{{ order.orderCode }}</NuxtLink></td>
              <td>{{ new Date(order.createdAt).toLocaleDateString('id-ID') }}</td>
              <td>{{ formatRupiah(order.total) }}</td>
              <td><StatusBadge :status="order.status" /></td>
              <td><StatusBadge :status="order.statusBayar" /></td>
            </tr>
            <tr v-if="orders.length === 0">
              <td colspan="5" style="text-align: center">Belum ada pesanan.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Pagination :pagination="pagination" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatRupiah } from '@lumier/shared';

definePageMeta({ layout: 'account', middleware: 'auth' });

const route = useRoute();
const statusFilters = [
  { value: '', label: 'Semua' },
  { value: 'pending', label: 'Pending' },
  { value: 'diproses', label: 'Diproses' },
  { value: 'dikirim', label: 'Dikirim' },
  { value: 'selesai', label: 'Selesai' },
  { value: 'batal', label: 'Batal' },
  { value: 'refund', label: 'Refund' },
];

const query = computed(() => ({
  status: typeof route.query.status === 'string' ? route.query.status : undefined,
  page: typeof route.query.page === 'string' ? route.query.page : '1',
  limit: '10',
}));

const { data } = await useFetch('/api/orders', { query });
const orders = computed<any[]>(() => data.value?.orders ?? []);
const pagination = computed(
  () => data.value?.pagination ?? { page: 1, limit: 10, total: 0, totalPages: 0 }
);
</script>
