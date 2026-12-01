<template>
  <section class="shop-page">
    <div class="container">
      <div class="breadcrumb">
        <NuxtLink to="/">Beranda</NuxtLink> / <span>Katalog</span>
      </div>

      <div class="shop-layout">
        <aside class="shop-sidebar">
          <div class="sidebar-header">
            <h3><i class="fas fa-filter"></i> Filter</h3>
            <button type="button" class="reset-filter" @click="resetFilters">Reset</button>
          </div>

          <form @submit.prevent="submitFilters">
            <div class="filter-group">
              <h4 class="filter-title">Gender</h4>
              <div class="filter-options">
                <label v-for="item in genders" :key="item.value" class="filter-checkbox">
                  <input
                    v-model="selectedGenders"
                    type="checkbox"
                    :value="item.value"
                  />
                  <span>{{ item.label }}</span>
                </label>
              </div>
            </div>

            <div class="filter-group">
              <h4 class="filter-title">Rentang Harga</h4>
              <div class="filter-options">
                <label v-for="item in priceRanges" :key="item.value" class="filter-checkbox">
                  <input
                    v-model="priceRange"
                    type="radio"
                    name="price"
                    :value="item.value"
                  />
                  <span>{{ item.label }}</span>
                </label>
              </div>
            </div>

            <div class="filter-group">
              <h4 class="filter-title">Brand</h4>
              <div class="filter-options">
                <label v-for="brand in brands" :key="brand.brandId" class="filter-checkbox">
                  <input
                    v-model="selectedBrands"
                    type="checkbox"
                    :value="String(brand.brandId)"
                  />
                  <span>{{ brand.namaBrand }}</span>
                </label>
              </div>
            </div>

            <div class="filter-group">
              <h4 class="filter-title">Jenis Aroma</h4>
              <div class="filter-options">
                <label v-for="aroma in aromas" :key="aroma" class="filter-checkbox">
                  <input v-model="selectedAromas" type="checkbox" :value="aroma" />
                  <span style="text-transform: capitalize">{{ aroma }}</span>
                </label>
              </div>
            </div>

            <button type="submit" class="btn btn-filter">Terapkan Filter</button>
          </form>
        </aside>

        <div class="shop-main">
          <div class="shop-toolbar">
            <form class="shop-search" @submit.prevent="submitFilters">
              <input v-model="search" type="text" placeholder="Cari produk atau brand..." />
              <button type="submit"><i class="fas fa-search"></i></button>
            </form>

            <select v-model="sort" class="admin-select" @change="submitFilters">
              <option value="terbaru">Terbaru</option>
              <option value="termurah">Termurah</option>
              <option value="termahal">Termahal</option>
              <option value="nama">Nama</option>
              <option value="terlaris">Terlaris</option>
            </select>
          </div>

          <p class="result-count">
            Menampilkan {{ products.length }} dari {{ pagination.total }} produk
          </p>

          <div v-if="pending" class="product-grid">
            <div v-for="n in 8" :key="n" class="product-card skeleton" />
          </div>

          <div v-else-if="products.length" class="product-grid">
            <ProductCard v-for="product in products" :key="product.productId" :product="product" />
          </div>

          <div v-else class="empty-state">
            <i class="fas fa-box-open"></i>
            <h3>Produk tidak ditemukan</h3>
            <p>Coba ubah filter atau kata kunci pencarian.</p>
          </div>

          <Pagination :pagination="pagination" />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const route = useRoute();
const router = useRouter();

const { data: brandsData } = await useFetch('/api/brands');
const { data: categoriesData } = await useFetch('/api/categories');

const brands = computed<any[]>(() => brandsData.value?.brands ?? []);
const categories = computed<any[]>(() => categoriesData.value?.categories ?? []);

const genders = [
  { value: 'pria', label: 'Pria' },
  { value: 'wanita', label: 'Wanita' },
  { value: 'unisex', label: 'Unisex' },
];

const aromas = [
  'woody',
  'floral',
  'fresh',
  'oriental',
  'citrus',
  'spicy',
  'aquatic',
  'gourmand',
];

const priceRanges = [
  { value: '0-500', label: 'Dibawah Rp 500.000', min: 0, max: 500000 },
  { value: '500-1000', label: 'Rp 500.000 - Rp 1.000.000', min: 500000, max: 1000000 },
  { value: '1000+', label: 'Diatas Rp 1.000.000', min: 1000000, max: undefined },
];

function toArray(value: unknown): string[] {
  if (!value) return [];
  return Array.isArray(value) ? value.map(String) : String(value).split(',').filter(Boolean);
}

const search = ref(typeof route.query.q === 'string' ? route.query.q : '');
const sort = ref(typeof route.query.sort === 'string' ? route.query.sort : 'terbaru');
const selectedGenders = ref<string[]>(toArray(route.query.gender));
const selectedBrands = ref<string[]>(toArray(route.query.brand));
const selectedAromas = ref<string[]>(toArray(route.query.aroma));
const priceRange = ref(typeof route.query.harga === 'string' ? route.query.harga : '');

const query = computed(() => {
  const range = priceRanges.find((item) => item.value === priceRange.value);
  return {
    q: search.value || undefined,
    sort: sort.value,
    gender: selectedGenders.value.join(',') || undefined,
    brand: selectedBrands.value.join(',') || undefined,
    aroma: selectedAromas.value.join(',') || undefined,
    hargaMin: range?.min,
    hargaMax: range?.max,
    kategori: typeof route.query.kategori === 'string' ? route.query.kategori : undefined,
    page: typeof route.query.page === 'string' ? route.query.page : '1',
    limit: '12',
  };
});

const { data, pending } = await useFetch('/api/products', { query });

const products = computed<any[]>(() => data.value?.products ?? []);
const pagination = computed(
  () =>
    data.value?.pagination ?? {
      page: 1,
      limit: 12,
      total: 0,
      totalPages: 0,
    }
);

function submitFilters() {
  const range = priceRanges.find((item) => item.value === priceRange.value);
  router.push({
    path: '/products',
    query: {
      q: search.value || undefined,
      sort: sort.value,
      gender: selectedGenders.value.join(',') || undefined,
      brand: selectedBrands.value.join(',') || undefined,
      aroma: selectedAromas.value.join(',') || undefined,
      harga: priceRange.value || undefined,
      hargaMin: range?.min,
      hargaMax: range?.max,
      page: 1,
    },
  });
}

function resetFilters() {
  search.value = '';
  sort.value = 'terbaru';
  selectedGenders.value = [];
  selectedBrands.value = [];
  selectedAromas.value = [];
  priceRange.value = '';
  router.push({ path: '/products', query: {} });
}
</script>
