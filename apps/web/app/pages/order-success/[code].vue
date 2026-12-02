<template>
  <section class="section">
    <div class="container" style="max-width: 760px">
      <div class="success-card">
        <div class="success-icon"><i class="fas fa-check"></i></div>
        <h1>Pesanan Berhasil!</h1>
        <p>Terima kasih telah berbelanja di Lumiere Parfum.</p>

        <div v-if="tracking" class="success-summary">
          <div class="summary-row">
            <span>Kode Pesanan</span>
            <strong>{{ tracking.orderCode }}</strong>
          </div>
          <div class="summary-row">
            <span>Total</span>
            <strong>{{ formatRupiah(tracking.total) }}</strong>
          </div>
          <div class="summary-row">
            <span>Kurir</span>
            <strong>{{ tracking.kurirNama || tracking.kurir }}</strong>
          </div>
          <div class="summary-row">
            <span>Status</span>
            <strong>{{ tracking.status }}</strong>
          </div>
        </div>

        <div v-if="tracking" class="payment-instruction">
          <h3>Instruksi Pembayaran</h3>
          <template v-if="tracking.metodeBayar === 'cod'">
            <p>Siapkan uang tunai sebesar <strong>{{ formatRupiah(tracking.total) }}</strong> saat kurir tiba.</p>
          </template>
          <template v-else>
            <p>
              Silakan transfer ke <strong>{{ paymentMethod?.nama || tracking.metodeBayar }}</strong>
              sebesar <strong>{{ formatRupiah(tracking.total) }}</strong>.
            </p>
            <p class="muted">{{ paymentMethod?.deskripsi }}</p>
          </template>
        </div>

        <p v-if="message" class="auth-error">{{ message }}</p>

        <div class="success-actions">
          <NuxtLink to="/account/orders" class="btn btn-gold">Lihat Pesanan Saya</NuxtLink>
          <NuxtLink to="/products" class="btn btn-outline">Belanja Lagi</NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { formatRupiah, PAYMENT_METHODS } from '@lumier/shared';

const route = useRoute();
const code = route.params.code as string;
const tracking = ref<any>(null);
const message = ref('');

try {
  const result = await useFetch(`/api/orders/track/${encodeURIComponent(code)}`);
  tracking.value = result.data.value?.tracking ?? null;
} catch {
  message.value = 'Gagal memuat detail pesanan.';
}

const paymentMethod = computed(() => {
  const key = tracking.value?.metodeBayar as keyof typeof PAYMENT_METHODS | undefined;
  return key ? PAYMENT_METHODS[key] : null;
});
</script>
