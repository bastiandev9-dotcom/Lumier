<template>
  <section class="cart-section">
    <div class="container">
      <div class="breadcrumb">
        <NuxtLink to="/">Beranda</NuxtLink> / <span>Keranjang</span>
      </div>

      <h1 class="cart-title">Keranjang Belanja</h1>

      <div v-if="cartState.items.length" class="cart-layout">
        <div class="cart-items-area">
          <div v-for="item in cartState.items" :key="item.id" class="cart-item">
            <div class="item-image">
              <img :src="imageUrl(item.product.gambarUtama)" :alt="item.product.namaProduk" />
            </div>
            <div class="item-details">
              <div class="item-header">
                <div>
                  <p class="item-brand">{{ item.product.brand?.namaBrand }}</p>
                  <h3>{{ item.product.namaProduk }}</h3>
                  <p v-if="item.variant" class="item-variant">{{ item.variant.ukuran }}</p>
                </div>
                <button type="button" class="btn-remove" @click="removeItem(item.id)">
                  <i class="fas fa-trash-alt"></i>
                </button>
              </div>
              <div class="item-footer">
                <div class="item-qty">
                  <button type="button" class="qty-btn-sm" @click="changeQty(item, -1)">-</button>
                  <input
                    class="qty-input-sm"
                    type="number"
                    min="1"
                    :value="item.qty"
                    @change="onQtyChange(item, $event)"
                  />
                  <button type="button" class="qty-btn-sm" @click="changeQty(item, 1)">+</button>
                </div>
                <div class="item-price">
                  <span class="price-each">{{ formatRupiah(item.hargaSatuan) }} /pcs</span>
                  <span class="price-total">{{ formatRupiah(item.subtotal) }}</span>
                </div>
              </div>
            </div>
          </div>

          <button type="button" class="btn btn-outline" style="margin-top: 20px" @click="clearCart">
            Kosongkan Keranjang
          </button>
        </div>

        <aside class="cart-summary">
          <h3>Ringkasan Belanja</h3>
          <div class="summary-row">
            <span>Subtotal</span>
            <strong>{{ formatRupiah(cartState.subtotal) }}</strong>
          </div>
          <div class="summary-row">
            <span>Diskon</span>
            <strong>-{{ formatRupiah(promoDiskon) }}</strong>
          </div>
          <div class="summary-row total">
            <span>Total Sementara</span>
            <strong>{{ formatRupiah(cartState.subtotal - promoDiskon) }}</strong>
          </div>

          <div class="promo-form">
            <input v-model="promoCode" type="text" placeholder="Kode promo" />
            <button type="button" class="btn btn-outline" @click="apply">Terapkan</button>
          </div>
          <p v-if="message" class="form-message">{{ message }}</p>

          <NuxtLink to="/checkout" class="btn btn-gold" style="width: 100%; margin-top: 16px">
            Lanjut ke Checkout
          </NuxtLink>
          <NuxtLink to="/products" class="btn btn-outline" style="width: 100%; margin-top: 10px">
            Lanjut Belanja
          </NuxtLink>
        </aside>
      </div>

      <div v-else class="empty-state">
        <i class="fas fa-shopping-bag"></i>
        <h3>Keranjang masih kosong</h3>
        <p>Yuk mulai belanja parfum favoritmu.</p>
        <NuxtLink to="/products" class="btn" style="margin-top: 16px">Lihat Katalog</NuxtLink>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { formatRupiah } from '@lumier/shared';

const { cart: cartState, lastPromo, refresh, updateQty, removeItem, clear, applyPromo } = useCart();
const promoCode = ref('');
const message = ref('');

await refresh();

const promoDiskon = computed(() => lastPromo.value?.diskon ?? 0);

async function changeQty(item: any, delta: number) {
  const qty = item.qty + delta;
  if (qty < 1) return;
  await updateQty(item.id, qty);
}

async function onQtyChange(item: any, event: Event) {
  const qty = Number((event.target as HTMLInputElement).value);
  if (!Number.isInteger(qty) || qty < 1) return;
  await updateQty(item.id, qty);
}

async function remove(itemId: number) {
  await removeItem(itemId);
}

async function clearCart() {
  await clear();
}

async function apply() {
  message.value = '';
  try {
    await applyPromo(promoCode.value);
    message.value = 'Kode promo diterapkan.';
  } catch (error: any) {
    message.value = error?.data?.error || 'Kode promo tidak valid.';
  }
}
</script>
