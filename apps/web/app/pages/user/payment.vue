<template>
  <div>
    <div class="content-header">
      <h2>Instruksi Pembayaran</h2>
      <p v-if="order">{{ order.orderCode }}</p>
    </div>

    <p v-if="error" class="auth-error" style="margin-bottom: 16px">{{ error }}</p>

    <div v-if="loading" class="admin-card">Memuat instruksi pembayaran...</div>

    <div v-else-if="order" class="admin-card" style="max-width: 560px">
      <div class="admin-card-header">
        <h3>Detail Pembayaran</h3>
        <StatusBadge :status="order.status" />
      </div>

      <div class="pay-amount">{{ formatRupiah(order.total) }}</div>

      <template v-if="order.status === 'pending' || order.status === 'diproses'">
        <div v-if="isCod" class="payment-instruction" style="text-align: center">
          <i class="fas fa-hand-holding-usd" style="font-size: 2rem; color: var(--gold)"></i>
          <p style="margin-top: 10px; font-weight: 600">Bayar di Tempat (COD)</p>
          <p>
            Siapkan uang tunai sebesar <strong>{{ formatRupiah(order.total) }}</strong> saat kurir
            tiba.
          </p>
        </div>

        <div v-else class="payment-instruction">
          <h3>{{ paymentMethod?.nama || 'Transfer Bank' }}</h3>
          <p>{{ paymentMethod?.deskripsi }}</p>

          <div class="pay-row">
            <span>Jumlah Transfer</span>
            <strong>{{ formatRupiah(order.total) }}</strong>
          </div>

          <div class="pay-steps">
            <div class="pay-step">
              <span class="pay-step-num">1</span>
              <p>Buka aplikasi mobile banking atau ATM.</p>
            </div>
            <div class="pay-step">
              <span class="pay-step-num">2</span>
              <p>Transfer sesuai rekening dan jumlah di atas.</p>
            </div>
            <div class="pay-step">
              <span class="pay-step-num">3</span>
              <p>Simpan bukti transfer Anda.</p>
            </div>
            <div class="pay-step">
              <span class="pay-step-num">4</span>
              <p>Pesanan diproses setelah pembayaran dikonfirmasi admin (1x24 jam).</p>
            </div>
          </div>
        </div>

        <p class="muted" style="margin-top: 16px">
          <i class="fas fa-clock"></i> Batas waktu pembayaran: <strong>24 jam</strong> sejak
          pesanan dibuat.
        </p>
      </template>

      <template v-else>
        <p class="muted">Pesanan ini sudah tidak menunggu pembayaran.</p>
      </template>

      <div style="display: flex; gap: 10px; margin-top: 20px; flex-wrap: wrap">
        <NuxtLink :to="`/user/orders/${order.orderId}`" class="btn btn-outline">
          Lihat Detail Pesanan
        </NuxtLink>
        <NuxtLink to="/user/orders" class="btn btn-outline">Semua Pesanan</NuxtLink>
      </div>
    </div>

    <div v-else class="admin-card">Pesanan tidak ditemukan.</div>
  </div>
</template>

<script setup lang="ts">
import { formatRupiah } from '@lumier/shared';

definePageMeta({ layout: 'account', middleware: 'auth' });

const route = useRoute();
const orderId = Number(route.query.id);

const order = ref<any>(null);
const paymentMethods = ref<any[]>([]);
const loading = ref(true);
const error = ref('');

const paymentMethod = computed(
  () => paymentMethods.value.find((method) => method.id === order.value?.metodeBayar) ?? null
);
const isCod = computed(() => order.value?.metodeBayar === 'cod');

if (!Number.isInteger(orderId) || orderId <= 0) {
  await navigateTo('/user/orders', { replace: true });
} else {
  try {
    const [orderResult, optionsResult] = await Promise.all([
      useApi()<{ order: any }>(`/orders/${orderId}`),
      useApi()<{ paymentMethods: any[] }>('/checkout/options'),
    ]);
    order.value = orderResult.order;
    paymentMethods.value = optionsResult.paymentMethods ?? [];
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal memuat instruksi pembayaran.';
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  if (!order.value || order.value.status !== 'pending') return;
  try {
    const result = await useApi()<{ order: any }>(`/orders/${orderId}/payment`, {
      method: 'POST',
    });
    order.value = result.order;
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal memproses pembayaran.';
  }
});
</script>

<style scoped>
.pay-amount {
  font-size: 2rem;
  font-weight: 700;
  color: var(--gold);
  text-align: center;
  margin: 16px 0;
}

.pay-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid #e8e0d0;
  padding-top: 10px;
  margin-top: 10px;
}

.pay-steps {
  margin-top: 18px;
}

.pay-step {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 12px 0;
}

.pay-step p {
  margin: 0;
}

.pay-step-num {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--gold);
  color: #fff;
  font-size: 0.8rem;
  font-weight: 700;
}
</style>
