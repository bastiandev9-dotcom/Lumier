<template>
  <div>
    <div class="content-header">
      <h2>Pembayaran</h2>
      <p>Daftar pembayaran dan verifikasi manual.</p>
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
              <th>Order</th>
              <th>Pelanggan</th>
              <th>Metode</th>
              <th>Jumlah</th>
              <th>Status</th>
              <th>Tanggal</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="payment in payments" :key="payment.paymentId">
              <td><NuxtLink :to="`/admin/orders/${payment.orderId}`">{{ payment.orderCode }}</NuxtLink></td>
              <td>{{ payment.customer?.nama }}</td>
              <td>{{ payment.metode }}</td>
              <td>{{ formatRupiah(payment.jumlah) }}</td>
              <td><StatusBadge :status="payment.status" /></td>
              <td>{{ new Date(payment.createdAt).toLocaleDateString('id-ID') }}</td>
            </tr>
            <tr v-if="payments.length === 0">
              <td colspan="6" style="text-align: center">Belum ada pembayaran.</td>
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

const query = computed(() => ({
  q: q.value || undefined,
  page: typeof route.query.page === 'string' ? route.query.page : '1',
  limit: '10',
}));

const { data } = await useFetch('/api/admin/payments', { query });
const payments = computed<any[]>(() => data.value?.payments ?? []);
const pagination = computed(() => data.value?.pagination ?? { page: 1, limit: 10, total: 0, totalPages: 0 });

function search() {
  router.push({ query: { ...route.query, q: q.value || undefined, page: 1 } });
}
</script>
