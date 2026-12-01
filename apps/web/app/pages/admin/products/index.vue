<template>
  <div>
    <div class="content-header">
      <h2>Kelola Produk</h2>
      <p>Tambah, edit, dan kelola varian/galeri/notes produk.</p>
    </div>

    <div class="admin-toolbar">
      <input v-model="q" type="text" placeholder="Cari produk / slug" @keyup.enter="search" />
      <select v-model="status" @change="search">
        <option value="">Semua Status</option>
        <option value="aktif">Aktif</option>
        <option value="habis">Habis</option>
        <option value="nonaktif">Nonaktif</option>
        <option value="draft">Draft</option>
      </select>
      <NuxtLink to="/admin/products/new" class="btn btn-admin-add"><i class="fas fa-plus"></i> Tambah Produk</NuxtLink>
    </div>

    <div class="admin-card">
      <div class="table-responsive">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Produk</th>
              <th>Brand</th>
              <th>Harga</th>
              <th>Stok</th>
              <th>Status</th>
              <th>Varian</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="product in products" :key="product.productId">
              <td>
                <div class="product-cell">
                  <img :src="imageUrl(product.gambarUtama)" :alt="product.namaProduk" />
                  <div>
                    <strong>{{ product.namaProduk }}</strong>
                    <small>{{ product.slug }}</small>
                  </div>
                </div>
              </td>
              <td>{{ product.brand?.namaBrand }}</td>
              <td>
                <span v-if="product.hargaDiskon" class="price-original">{{ formatRupiah(product.harga) }}</span>
                {{ formatRupiah(effectivePrice(product)) }}
              </td>
              <td>{{ product.stok }}</td>
              <td><StatusBadge :status="product.status" /></td>
              <td>{{ product.variantCount }}</td>
              <td class="table-actions">
                <NuxtLink :to="`/admin/products/${product.productId}`" class="btn-icon btn-edit">
                  <i class="fas fa-pen"></i>
                </NuxtLink>
                <button type="button" class="btn-icon btn-delete" @click="remove(product.productId)">
                  <i class="fas fa-trash"></i>
                </button>
              </td>
            </tr>
            <tr v-if="products.length === 0">
              <td colspan="7" style="text-align: center">Belum ada produk.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Pagination :pagination="pagination" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatRupiah, effectivePrice } from '@lumier/shared';

definePageMeta({ layout: 'admin', middleware: 'admin' });

const route = useRoute();
const router = useRouter();
const q = ref(typeof route.query.q === 'string' ? route.query.q : '');
const status = ref(typeof route.query.status === 'string' ? route.query.status : '');

const query = computed(() => ({
  q: q.value || undefined,
  status: status.value || undefined,
  page: typeof route.query.page === 'string' ? route.query.page : '1',
  limit: '10',
}));

const { data, refresh } = await useFetch('/api/admin/products', { query });
const products = computed<any[]>(() => data.value?.products ?? []);
const pagination = computed(() => data.value?.pagination ?? { page: 1, limit: 10, total: 0, totalPages: 0 });

function search() {
  router.push({ query: { ...route.query, q: q.value || undefined, status: status.value || undefined, page: 1 } });
}

async function remove(productId: number) {
  if (!confirm('Hapus produk ini?')) return;
  try {
    await useApi()(`/admin/products/${productId}`, { method: 'DELETE' });
    await refresh();
  } catch (error: any) {
    alert(error?.data?.error || 'Gagal menghapus produk.');
  }
}
</script>
