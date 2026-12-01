<template>
  <section class="product-detail-v2">
    <div class="container">
      <div class="breadcrumb">
        <NuxtLink to="/">Beranda</NuxtLink> /
        <NuxtLink to="/products">Katalog</NuxtLink> /
        <span>{{ product?.namaProduk || 'Produk' }}</span>
      </div>

      <div v-if="product" class="product-detail-grid-v2">
        <div class="product-gallery-v2">
          <div class="gallery-main-v2">
            <span v-if="product.isBestSeller" class="badge badge-detail">Best Seller</span>
            <img :src="imageUrl(activeImage)" :alt="product.namaProduk" />
          </div>
          <div class="gallery-thumbs-v2">
            <button
              v-for="(image, index) in galleryImages"
              :key="index"
              type="button"
              class="thumb-v2"
              :class="{ active: activeImage === image }"
              @click="activeImage = image"
            >
              <img :src="imageUrl(image)" :alt="`${product.namaProduk} ${Number(index) + 1}`" />
            </button>
          </div>
        </div>

        <div class="product-info-v2">
          <p class="brand-name-v2">{{ product.brand?.namaBrand }}</p>
          <h1 class="product-title-v2">{{ product.namaProduk }}</h1>

          <div class="detail-rating-v2">
            <span class="rating-text-v2">{{ Number(product.ratingAvg).toFixed(1) }} / 5.0</span>
            <span class="sold-count-v2">{{ product.totalTerjual }} terjual</span>
          </div>

          <div class="detail-price-v2">
            <span v-if="product.hargaDiskon" class="price-original-v2">
              {{ formatRupiah(product.harga) }}
            </span>
            <span class="price-final-v2">{{ formatRupiah(product.hargaEfektif) }}</span>
          </div>

          <div v-if="product.notes?.length" class="fragrance-notes-v2">
            <p class="notes-label-v2"><i class="fas fa-wind"></i> Notes Aroma:</p>
            <div class="notes-tags-v2">
              <span v-for="note in product.notes" :key="note.noteId" class="note-tag-v2">
                {{ note.note }}
              </span>
            </div>
          </div>

          <div class="variant-selector">
            <p v-if="product.variants?.length" class="selector-label-v2">
              Ukuran:
              <strong>{{ selectedVariant?.ukuran || product.variants[0]?.ukuran }}</strong>
            </p>
            <div v-if="product.variants?.length" class="variant-options">
              <button
                v-for="variant in product.variants"
                :key="variant.variantId"
                type="button"
                class="variant-btn"
                :class="{ active: selectedVariant?.variantId === variant.variantId }"
                @click="selectedVariant = variant"
              >
                {{ variant.ukuran }}
              </button>
            </div>

            <p class="selector-label-v2">Kategori: <strong>{{ product.category?.namaKategori }}</strong></p>
          </div>

          <div class="quantity-selector-v2">
            <p class="selector-label-v2">Jumlah:</p>
            <div class="qty-control-v2">
              <button type="button" class="qty-btn-v2" @click="decreaseQty">-</button>
              <input v-model.number="qty" type="number" min="1" :max="availableStock" />
              <button type="button" class="qty-btn-v2" @click="increaseQty">+</button>
            </div>
            <p class="stock-info-v2">
              <i class="fas fa-check-circle"></i> Stok tersedia: {{ availableStock }} pcs
            </p>
          </div>

          <div class="product-actions">
            <button type="button" class="btn btn-gold" :disabled="adding" @click="addToCart">
              <i class="fas fa-shopping-bag"></i> Tambah ke Keranjang
            </button>
            <button type="button" class="btn btn-outline" @click="toggleWishlist">
              <i :class="wishlisted ? 'fas fa-heart' : 'far fa-heart'"></i>
              {{ wishlisted ? 'Di Wishlist' : 'Wishlist' }}
            </button>
          </div>

          <p v-if="message" class="form-message">{{ message }}</p>

          <div class="product-description">
            <h3>Deskripsi</h3>
            <p>{{ product.deskripsi }}</p>
          </div>
        </div>
      </div>

      <div v-else-if="pending" class="container" style="padding: 60px 0">Memuat produk...</div>

      <div v-else class="container" style="padding: 60px 0; text-align: center">
        <h2>Produk tidak ditemukan</h2>
        <NuxtLink to="/products" class="btn" style="margin-top: 16px">Kembali ke Katalog</NuxtLink>
      </div>

      <section v-if="product?.reviews?.length" class="reviews-section">
        <div class="container">
          <h2 class="section-title">Ulasan Pelanggan</h2>
          <div class="review-list">
            <article v-for="review in product.reviews" :key="review.reviewId" class="review-card">
              <div class="review-header">
                <strong>{{ review.user?.nama || 'Pelanggan' }}</strong>
                <span class="stars">
                  <i v-for="n in 5" :key="n" :class="n <= review.rating ? 'fas fa-star' : 'far fa-star'"></i>
                </span>
              </div>
              <p>{{ review.komentar }}</p>
              <small>{{ new Date(review.createdAt).toLocaleDateString('id-ID') }}</small>
            </article>
          </div>
        </div>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { formatRupiah } from '@lumier/shared';

const route = useRoute();
const slug = route.params.slug as string;
const { data, pending } = await useFetch(`/api/products/${encodeURIComponent(slug)}`);
const product = computed<any>(() => data.value?.product ?? null);

useSeoMeta({
  title: computed(() => `${product.value?.namaProduk ?? 'Produk'} - Lumiere Parfum`),
  description: computed(() => product.value?.deskripsi ?? ''),
  ogImage: computed(() => imageUrl(product.value?.gambarUtama)),
});

const galleryImages = computed(() => {
  if (!product.value) return [] as string[];
  const images = product.value.gallery?.map((item: any) => item.gambar) ?? [];
  if (images.length === 0) images.push(product.value.gambarUtama);
  return images;
});

const activeImage = ref<string>('');
watch(
  galleryImages,
  (images) => {
    if (!activeImage.value && images.length) activeImage.value = images[0];
  },
  { immediate: true }
);

const selectedVariant = ref<any>(null);
watch(
  product,
  (value) => {
    selectedVariant.value = value?.variants?.[0] ?? null;
  },
  { immediate: true }
);

const availableStock = computed(() => {
  if (!product.value) return 0;
  return selectedVariant.value ? selectedVariant.value.stok : product.value.stok;
});

const qty = ref(1);
function increaseQty() {
  if (qty.value < availableStock.value) qty.value += 1;
}
function decreaseQty() {
  if (qty.value > 1) qty.value -= 1;
}

const cart = useCart();
const wishlist = useWishlist();
const auth = useAuth();
const adding = ref(false);
const message = ref('');
const wishlisted = ref(false);

onMounted(async () => {
  await Promise.all([cart.refresh(), auth.refresh()]);
  if (auth.user.value) {
    await wishlist.refresh();
    wishlisted.value = wishlist.has(product.value?.productId);
  }
});

async function addToCart() {
  if (!product.value) return;
  adding.value = true;
  message.value = '';
  try {
    await cart.addItem({
      productId: product.value.productId,
      variantId: selectedVariant.value?.variantId ?? null,
      qty: qty.value,
    });
    message.value = 'Produk berhasil ditambahkan ke keranjang.';
  } catch (error: any) {
    message.value = error?.data?.error || 'Gagal menambahkan produk.';
  } finally {
    adding.value = false;
  }
}

async function toggleWishlist() {
  if (!product.value) return;
  if (!auth.user.value) {
    await navigateTo('/login');
    return;
  }
  try {
    wishlisted.value = await wishlist.toggle(product.value.productId);
  } catch (error: any) {
    message.value = error?.data?.error || 'Gagal memperbarui wishlist.';
  }
}
</script>
