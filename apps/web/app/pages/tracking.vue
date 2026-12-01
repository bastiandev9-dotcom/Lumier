<template>
  <section class="page-hero" style="background: var(--black); color: #fff; padding: 60px 0; text-align: center">
    <div class="container">
      <h1 style="color: var(--gold)">LACAK PESANAN</h1>
      <p>Pantau status pengiriman pesanan Anda.</p>
    </div>
  </section>

  <section class="section">
    <div class="container" style="max-width: 820px">
      <form class="tracking-form" @submit.prevent="search">
        <input v-model="code" type="text" placeholder="Contoh: LMR-XXXXXXXX" />
        <button type="submit" class="btn">Lacak</button>
      </form>

      <p v-if="message" class="auth-error">{{ message }}</p>

      <div v-if="tracking" class="tracking-result">
        <div class="tracking-header">
          <div>
            <h2>{{ tracking.orderCode }}</h2>
            <p>{{ new Date(tracking.createdAt).toLocaleDateString('id-ID') }}</p>
          </div>
          <span class="status-badge" :class="`status-${tracking.status}`">
            {{ tracking.status }}
          </span>
        </div>

        <div v-if="tracking.resi" class="resi-box">
          No. Resi: <strong>{{ tracking.resi }}</strong> ({{ tracking.kurir?.toUpperCase() }})
        </div>

        <h3>Item Pesanan</h3>
        <div v-for="item in tracking.items" :key="item.itemId" class="tracking-item">
          <img :src="imageUrl(item.gambar)" :alt="item.namaProduk" />
          <div>
            <strong>{{ item.namaProduk }}</strong>
            <p>{{ item.brand }}<span v-if="item.ukuran"> - {{ item.ukuran }}</span></p>
            <small>{{ item.qty }} x {{ formatRupiah(item.hargaSatuan) }}</small>
          </div>
          <span>{{ formatRupiah(item.subtotal) }}</span>
        </div>

        <h3>Riwayat Status</h3>
        <div class="timeline">
          <div v-for="(log, index) in tracking.timeline" :key="index" class="timeline-item">
            <span class="timeline-dot" />
            <div>
              <strong>{{ log.statusBaru }}</strong>
              <p v-if="log.keterangan">{{ log.keterangan }}</p>
              <small>{{ new Date(log.createdAt).toLocaleString('id-ID') }}</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { formatRupiah } from '@lumier/shared';

const code = ref('');
const tracking = ref<any>(null);
const message = ref('');

async function search() {
  message.value = '';
  tracking.value = null;
  if (!code.value.trim()) {
    message.value = 'Masukkan kode pesanan.';
    return;
  }
  try {
    const result = await useApi()<{ tracking: any }>(
      `/orders/track/${encodeURIComponent(code.value.trim())}`
    );
    tracking.value = result.tracking;
  } catch (error: any) {
    message.value = error?.data?.error || 'Pesanan tidak ditemukan.';
  }
}
</script>
