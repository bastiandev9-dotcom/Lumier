<template>
  <div>
    <div class="content-header">
      <h2>Pesanan {{ order?.orderCode }}</h2>
      <p>{{ new Date(order?.createdAt).toLocaleDateString('id-ID') }}</p>
    </div>

    <div v-if="order" class="order-detail-grid">
      <div class="admin-card">
        <div class="admin-card-header"><h3>Item Pesanan</h3></div>
        <div class="table-responsive">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Produk</th>
                <th>Ukuran</th>
                <th>Qty</th>
                <th>Harga</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in order.items" :key="item.itemId">
                <td>
                  <div class="order-item-info">
                    <img :src="imageUrl(item.gambar)" :alt="item.namaProduk" />
                    <div>
                      <strong>{{ item.namaProduk }}</strong>
                      <p>{{ item.brand }}</p>
                    </div>
                  </div>
                </td>
                <td>{{ item.ukuran || '-' }}</td>
                <td>{{ item.qty }}</td>
                <td>{{ formatRupiah(item.hargaSatuan) }}</td>
                <td>{{ formatRupiah(item.subtotal) }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td colspan="4" style="text-align: right">Subtotal</td>
                <td>{{ formatRupiah(order.subtotal) }}</td>
              </tr>
              <tr>
                <td colspan="4" style="text-align: right">Ongkir</td>
                <td>{{ formatRupiah(order.ongkir) }}</td>
              </tr>
              <tr v-if="order.diskon">
                <td colspan="4" style="text-align: right">Diskon</td>
                <td>-{{ formatRupiah(order.diskon) }}</td>
              </tr>
              <tr>
                <td colspan="4" style="text-align: right"><strong>Total</strong></td>
                <td><strong>{{ formatRupiah(order.total) }}</strong></td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div v-if="order.status === 'selesai'" class="review-forms">
          <h3>Tulis Ulasan</h3>
          <p v-if="reviewMessage" class="auth-success">{{ reviewMessage }}</p>
          <p v-if="reviewError" class="auth-error">{{ reviewError }}</p>
          <div v-for="item in order.items" :key="`review-${item.itemId}`" class="review-form">
            <h4>{{ item.namaProduk }}</h4>
            <div class="form-group">
              <label>Rating</label>
              <select v-model="reviewForms[item.productId]!.rating">
                <option v-for="n in 5" :key="n" :value="n">{{ n }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>Komentar</label>
              <textarea
                v-model="reviewForms[item.productId]!.komentar"
                rows="3"
                placeholder="Bagaimana produk ini?"
              />
            </div>
            <button
              type="button"
              class="btn btn-outline"
              :disabled="submittingReview"
              @click="submitReview(item.productId)"
            >
              Kirim Ulasan
            </button>
          </div>
        </div>
      </div>

      <aside class="order-side">
        <div class="admin-card">
          <div class="admin-card-header"><h3>Status</h3></div>
          <p><StatusBadge :status="order.status" /></p>
          <p class="muted">Pembayaran: <StatusBadge :status="order.statusBayar" /></p>
          <p v-if="order.resi" class="muted">Resi: <strong>{{ order.resi }}</strong></p>
          <NuxtLink
            v-if="order.status === 'pending'"
            :to="`/user/payment?id=${order.orderId}`"
            class="btn btn-sm btn-pay"
            style="display: inline-block; margin-top: 12px"
          >
            <i class="fas fa-credit-card"></i> Bayar Sekarang
          </NuxtLink>
        </div>

        <div class="admin-card">
          <div class="admin-card-header"><h3>Alamat</h3></div>
          <p><strong>{{ order.alamatSnapshot.nama }}</strong></p>
          <p class="muted">{{ order.alamatSnapshot.telepon }}</p>
          <p class="muted">
            {{ order.alamatSnapshot.alamat }}, {{ order.alamatSnapshot.kota }},
            {{ order.alamatSnapshot.kodepos }}
          </p>
        </div>

        <div class="admin-card">
          <div class="admin-card-header"><h3>Riwayat Status</h3></div>
          <div v-for="log in order.statusLogs" :key="log.logId" class="timeline-item">
            <span class="timeline-dot" />
            <div>
              <strong>{{ log.statusBaru }}</strong>
              <p>{{ log.keterangan }}</p>
              <small>{{ new Date(log.createdAt).toLocaleString('id-ID') }}</small>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatRupiah } from '@lumier/shared';

definePageMeta({ layout: 'account', middleware: 'auth' });

const route = useRoute();
const orderId = route.params.id as string;
const { data } = await useFetch(`/api/orders/${encodeURIComponent(orderId)}`);
const order = computed<any>(() => data.value?.order ?? null);

const reviewForms = reactive<Record<number, { rating: number; komentar: string }>>({});
watch(
  order,
  (value) => {
    if (!value) return;
    for (const item of value.items ?? []) {
      if (!reviewForms[item.productId]) {
        reviewForms[item.productId] = { rating: 5, komentar: '' };
      }
    }
  },
  { immediate: true }
);

const reviewMessage = ref('');
const reviewError = ref('');
const submittingReview = ref(false);

async function submitReview(productId: number) {
  reviewMessage.value = '';
  reviewError.value = '';
  submittingReview.value = true;
  try {
    await useApi()(`/orders/${encodeURIComponent(orderId)}/reviews`, {
      method: 'POST',
      body: { productId, ...reviewForms[productId] },
    });
    reviewMessage.value = 'Ulasan berhasil dikirim.';
  } catch (error: any) {
    reviewError.value = error?.data?.error || 'Gagal mengirim ulasan.';
  } finally {
    submittingReview.value = false;
  }
}
</script>
