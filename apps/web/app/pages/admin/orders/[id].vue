<template>
  <div>
    <div class="content-header">
      <h2>Pesanan {{ order?.orderCode }}</h2>
      <p>{{ new Date(order?.createdAt).toLocaleDateString('id-ID') }}</p>
    </div>

    <div v-if="order" class="admin-grid-2">
      <div class="admin-card">
        <div class="admin-card-header"><h3>Item Pesanan</h3></div>
        <div class="table-responsive">
          <table class="admin-table">
            <thead>
              <tr><th>Produk</th><th>Ukuran</th><th>Qty</th><th>Harga</th><th>Subtotal</th></tr>
            </thead>
            <tbody>
              <tr v-for="item in order.items" :key="item.itemId">
                <td>
                  <div class="order-item-info">
                    <img :src="imageUrl(item.gambar)" :alt="item.namaProduk" />
                    <div><strong>{{ item.namaProduk }}</strong><p>{{ item.brand }}</p></div>
                  </div>
                </td>
                <td>{{ item.ukuran || '-' }}</td>
                <td>{{ item.qty }}</td>
                <td>{{ formatRupiah(item.hargaSatuan) }}</td>
                <td>{{ formatRupiah(item.subtotal) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="order-summary" style="margin-top: 20px">
          <div class="summary-row"><span>Subtotal</span><strong>{{ formatRupiah(order.subtotal) }}</strong></div>
          <div class="summary-row"><span>Ongkir</span><strong>{{ formatRupiah(order.ongkir) }}</strong></div>
          <div class="summary-row"><span>Diskon</span><strong>-{{ formatRupiah(order.diskon) }}</strong></div>
          <div class="summary-row"><span>COD Fee</span><strong>{{ formatRupiah(order.codFee) }}</strong></div>
          <div class="summary-row total"><span>Total</span><strong>{{ formatRupiah(order.total) }}</strong></div>
        </div>

        <h3 style="margin-top: 24px">Update Status</h3>
        <div class="form-row">
          <div class="form-group">
            <label>Status</label>
            <select v-model="statusForm.status">
              <option v-for="item in statusOptions" :key="item" :value="item">{{ item }}</option>
            </select>
          </div>
          <div class="form-group">
            <label>Resi</label>
            <input v-model="statusForm.resi" type="text" />
          </div>
        </div>
        <div class="form-group">
          <label>Keterangan</label>
          <input v-model="statusForm.keterangan" type="text" />
        </div>
        <button type="button" class="btn btn-save-admin" :disabled="savingStatus" @click="updateStatus">
          Simpan Status
        </button>
        <button
          v-if="order.status === 'batal' || order.status === 'refund'"
          type="button"
          class="btn btn-outline"
          style="margin-left: 8px"
          @click="removeOrder"
        >
          Hapus Pesanan
        </button>

        <p v-if="message" class="auth-success" style="margin-top: 14px">{{ message }}</p>
        <p v-if="error" class="auth-error" style="margin-top: 14px">{{ error }}</p>
      </div>

      <aside class="order-side">
        <div class="admin-card">
          <div class="admin-card-header"><h3>Pelanggan</h3></div>
          <p><strong>{{ order.customer?.nama }}</strong></p>
          <p class="muted">{{ order.customer?.email }}</p>
          <p class="muted">{{ order.customer?.telepon }}</p>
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
          <div class="admin-card-header"><h3>Pembayaran</h3></div>
          <div v-for="payment in order.payments" :key="payment.paymentId" class="payment-row">
            <div>
              <strong>{{ payment.metode }}</strong>
              <p class="muted">{{ formatRupiah(payment.jumlah) }} - {{ payment.status }}</p>
            </div>
            <div class="payment-actions">
              <button type="button" class="btn btn-outline" @click="verifyPayment(payment.paymentId, 'success')">
                Lunas
              </button>
              <button type="button" class="btn btn-outline" @click="verifyPayment(payment.paymentId, 'failed')">
                Gagal
              </button>
            </div>
          </div>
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

definePageMeta({ layout: 'admin', middleware: 'admin' });

const route = useRoute();
const orderId = route.params.id as string;
const { data, refresh } = await useFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`);
const order = computed<any>(() => data.value?.order ?? null);

const statusOptions = ['pending', 'diproses', 'dikirim', 'selesai', 'batal', 'refund'];
const statusForm = reactive({ status: '', resi: '', keterangan: '' });
const savingStatus = ref(false);
const message = ref('');
const error = ref('');

watch(
  order,
  (value) => {
    if (value) {
      statusForm.status = value.status;
      statusForm.resi = value.resi || '';
      statusForm.keterangan = '';
    }
  },
  { immediate: true }
);

async function updateStatus() {
  savingStatus.value = true;
  message.value = '';
  error.value = '';
  try {
    await useApi()(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: statusForm,
    });
    message.value = 'Status berhasil diperbarui.';
    await refresh();
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal memperbarui status.';
  } finally {
    savingStatus.value = false;
  }
}

async function verifyPayment(paymentId: number, status: string) {
  message.value = '';
  error.value = '';
  try {
    await useApi()(`/admin/payments/${paymentId}/verify`, {
      method: 'PATCH',
      body: { status },
    });
    message.value = 'Pembayaran berhasil diverifikasi.';
    await refresh();
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal memverifikasi pembayaran.';
  }
}

async function removeOrder() {
  if (!confirm('Hapus pesanan ini?')) return;
  try {
    await useApi()(`/admin/orders/${encodeURIComponent(orderId)}`, { method: 'DELETE' });
    await navigateTo('/admin/orders');
  } catch (err: any) {
    error.value = err?.data?.error || 'Gagal menghapus pesanan.';
  }
}
</script>
