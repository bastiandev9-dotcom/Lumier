<template>
  <div>
    <div class="content-header">
      <h2>Kelola Pesanan</h2>
      <p>Perbarui status dan resi pesanan.</p>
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

    <form class="admin-toolbar" @submit.prevent="search">
      <input v-model="q" type="text" placeholder="Cari kode / pelanggan" />
      <button type="submit" class="btn">Cari</button>
    </form>

    <div class="admin-card">
      <div class="table-responsive">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Pelanggan</th>
              <th>Tanggal</th>
              <th>Total</th>
              <th>Kurir</th>
              <th>Status</th>
              <th>Pembayaran</th>
              <th>Resi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in orders" :key="order.orderId">
              <td><NuxtLink :to="`/admin/orders/${order.orderId}`">{{ order.orderCode }}</NuxtLink></td>
              <td>{{ order.customer?.nama }}</td>
              <td>{{ new Date(order.createdAt).toLocaleDateString('id-ID') }}</td>
              <td>{{ formatRupiah(order.total) }}</td>
              <td>{{ order.kurir }}</td>
              <td><StatusBadge :status="order.status" /></td>
              <td><StatusBadge :status="order.statusBayar" /></td>
              <td>{{ order.resi || '-' }}</td>
            </tr>
            <tr v-if="orders.length === 0">
              <td colspan="8" style="text-align: center">Tidak ada pesanan.</td>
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

definePageMeta({ layout: 'admin', middleware: 'admin' });

const route = useRoute();
const router = useRouter();
const q = ref(typeof route.query.q === 'string' ? route.query.q : '');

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
  q: q.value || undefined,
  page: typeof route.query.page === 'string' ? route.query.page : '1',
  limit: '10',
}));

const { data } = await useFetch('/api/admin/orders', { query });
const orders = computed<any[]>(() => data.value?.orders ?? []);
const pagination = computed(() => data.value?.pagination ?? { page: 1, limit: 10, total: 0, totalPages: 0 });

function search() {
  router.push({ query: { ...route.query, q: q.value || undefined, page: 1 } });
}
</script>
