<template>
  <section class="checkout-section">
    <div class="container">
      <div class="breadcrumb">
        <NuxtLink to="/">Beranda</NuxtLink> /
        <NuxtLink to="/cart">Keranjang</NuxtLink> / <span>Checkout</span>
      </div>

      <h1 class="checkout-title">Checkout</h1>

      <div class="checkout-layout">
        <div class="checkout-form-area">
          <div class="form-card">
            <div class="form-header">
              <span class="form-icon"><i class="fas fa-map-marker-alt"></i></span>
              <h3>Alamat Pengiriman</h3>
            </div>
            <div class="form-body">
              <div v-if="addresses.length" class="address-options">
                <label
                  v-for="address in addresses"
                  :key="address.addressId"
                  class="address-option"
                  :class="{ selected: addressMode === 'saved' && selectedAddressId === address.addressId }"
                >
                  <input
                    v-model="selectedAddressId"
                    type="radio"
                    :value="address.addressId"
                    @change="addressMode = 'saved'"
                  />
                  <div>
                    <strong>{{ address.label }}</strong>
                    <span v-if="address.isDefault" class="badge-default">Utama</span>
                    <p>{{ address.namaPenerima }} - {{ address.telepon }}</p>
                    <p class="address-detail">
                      {{ address.alamatLengkap }}, {{ address.kota }}, {{ address.kodepos }}
                    </p>
                  </div>
                </label>
              </div>

              <label class="address-option" :class="{ selected: addressMode === 'manual' }">
                <input v-model="addressMode" type="radio" value="manual" />
                <span>Gunakan alamat lain</span>
              </label>

              <div v-if="addressMode === 'manual'" class="manual-address">
                <div class="form-row">
                  <div class="form-group">
                    <label>Nama Lengkap</label>
                    <input v-model="manual.nama" type="text" />
                  </div>
                  <div class="form-group">
                    <label>Nomor Telepon</label>
                    <input v-model="manual.telepon" type="tel" />
                  </div>
                </div>
                <div class="form-group">
                  <label>Alamat Lengkap</label>
                  <textarea v-model="manual.alamat" rows="3" />
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label>Kota</label>
                    <input v-model="manual.kota" type="text" />
                  </div>
                  <div class="form-group">
                    <label>Kode Pos</label>
                    <input v-model="manual.kodepos" type="text" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="form-card">
            <div class="form-header">
              <span class="form-icon"><i class="fas fa-shipping-fast"></i></span>
              <h3>Kurir Pengiriman</h3>
            </div>
            <div class="form-body">
              <div class="option-list">
                <label
                  v-for="courier in couriers"
                  :key="courier.id"
                  class="option-item"
                  :class="{ selected: kurir === courier.id }"
                >
                  <input v-model="kurir" type="radio" :value="courier.id" />
                  <div>
                    <strong>{{ courier.nama }}</strong>
                    <span>{{ courier.estimasi }}</span>
                  </div>
                  <span class="option-price">{{ formatRupiah(courier.harga) }}</span>
                </label>
              </div>
            </div>
          </div>

          <div class="form-card">
            <div class="form-header">
              <span class="form-icon"><i class="fas fa-credit-card"></i></span>
              <h3>Metode Pembayaran</h3>
            </div>
            <div class="form-body">
              <div class="option-list">
                <label
                  v-for="method in paymentMethods"
                  :key="method.id"
                  class="option-item"
                  :class="{ selected: metodeBayar === method.id }"
                >
                  <input v-model="metodeBayar" type="radio" :value="method.id" />
                  <div>
                    <strong>{{ method.nama }}</strong>
                    <span>{{ method.deskripsi }}</span>
                  </div>
                </label>
              </div>
            </div>
          </div>
        </div>

        <aside class="checkout-summary">
          <h3>Ringkasan Pesanan</h3>
          <div class="summary-row">
            <span>Subtotal</span>
            <strong>{{ formatRupiah(cartState.subtotal) }}</strong>
          </div>
          <div class="summary-row">
            <span>Ongkir</span>
            <strong>{{ formatRupiah(ongkir) }}</strong>
          </div>
          <div v-if="codFeeSelected > 0" class="summary-row">
            <span>Biaya COD</span>
            <strong>{{ formatRupiah(codFeeSelected) }}</strong>
          </div>
          <div class="summary-row total">
            <span>Total</span>
            <strong>{{ formatRupiah(total) }}</strong>
          </div>

          <div class="promo-form">
            <input v-model="promoCode" type="text" placeholder="Kode promo" />
            <button type="button" class="btn btn-outline" @click="submitPromo">Terapkan</button>
          </div>
          <p v-if="diskon" class="form-message">Diskon {{ formatRupiah(diskon) }}</p>
          <p v-if="message" class="form-message">{{ message }}</p>

          <button type="button" class="btn btn-gold" style="width: 100%; margin-top: 16px" :disabled="submitting" @click="submitOrder">
            Buat Pesanan
          </button>
        </aside>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { formatRupiah } from '@lumier/shared';

definePageMeta({ middleware: 'auth' });

const { cart: cartState, refresh: refreshCart, applyPromo } = useCart();
await refreshCart();

if (!cartState.value.items.length) {
  await navigateTo('/cart');
}

const { data: options } = await useFetch<any>('/checkout/options');
const addresses = computed<any[]>(() => options.value?.addresses ?? []);
const couriers = computed<any[]>(() => options.value?.couriers ?? []);
const paymentMethods = computed<any[]>(() => options.value?.paymentMethods ?? []);
const codFeeSetting = computed<number>(() => options.value?.codFee ?? 0);

const addressMode = ref<'saved' | 'manual'>('saved');
const selectedAddressId = ref<number | null>(addresses.value[0]?.addressId ?? null);
const manual = reactive({ nama: '', telepon: '', alamat: '', kota: '', kodepos: '' });
const kurir = ref(couriers.value[0]?.id ?? '');
const metodeBayar = ref(paymentMethods.value[0]?.id ?? '');
const promoCode = ref('');
const diskon = ref(0);
const message = ref('');
const submitting = ref(false);

const ongkir = computed(() => couriers.value.find((item) => item.id === kurir.value)?.harga ?? 0);
const codFeeSelected = computed(() => (metodeBayar.value === 'cod' ? codFeeSetting.value : 0));
const total = computed(() => Math.max(0, cartState.value.subtotal + ongkir.value + codFeeSelected.value - diskon.value));

async function submitPromo() {
  message.value = '';
  diskon.value = 0;
  if (!promoCode.value) return;
  try {
    const result: any = await applyPromo(promoCode.value);
    diskon.value = result.diskon;
    message.value = 'Kode promo diterapkan.';
  } catch (error: any) {
    message.value = error?.data?.error || 'Kode promo tidak valid.';
  }
}

async function submitOrder() {
  message.value = '';
  if (addressMode.value === 'manual') {
    if (!manual.nama || !manual.telepon || !manual.alamat || !manual.kota || !manual.kodepos) {
      message.value = 'Lengkapi alamat pengiriman.';
      return;
    }
  } else if (!selectedAddressId.value) {
    message.value = 'Pilih alamat pengiriman.';
    return;
  }

  submitting.value = true;
  try {
    const body: any = {
      kurir: kurir.value,
      metodeBayar: metodeBayar.value,
      promoCode: promoCode.value || undefined,
    };
    if (addressMode.value === 'saved') {
      body.addressId = selectedAddressId.value;
    } else {
      body.nama = manual.nama;
      body.telepon = manual.telepon;
      body.alamat = manual.alamat;
      body.kota = manual.kota;
      body.kodepos = manual.kodepos;
    }

    const result = await useApi()<{ order: { orderCode: string } }>('/checkout', {
      method: 'POST',
      body,
    });
    await navigateTo(`/order-success/${encodeURIComponent(result.order.orderCode)}`);
  } catch (error: any) {
    message.value = error?.data?.error || 'Gagal membuat pesanan.';
  } finally {
    submitting.value = false;
  }
}
</script>
