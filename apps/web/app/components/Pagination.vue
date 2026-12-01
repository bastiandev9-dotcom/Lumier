<template>
  <div v-if="pagination.totalPages > 1" class="pagination">
    <NuxtLink
      class="page-btn"
      :class="{ disabled: pagination.page <= 1 }"
      :to="pageLink(pagination.page - 1)"
    >
      <i class="fas fa-chevron-left"></i>
    </NuxtLink>

    <NuxtLink
      v-for="page in pages"
      :key="page"
      class="page-btn"
      :class="{ active: page === pagination.page }"
      :to="pageLink(page)"
    >
      {{ page }}
    </NuxtLink>

    <NuxtLink
      class="page-btn"
      :class="{ disabled: pagination.page >= pagination.totalPages }"
      :to="pageLink(pagination.page + 1)"
    >
      <i class="fas fa-chevron-right"></i>
    </NuxtLink>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  pagination: { page: number; limit: number; total: number; totalPages: number };
}>();

const route = useRoute();

const pages = computed(() => {
  const total = props.pagination.totalPages;
  const current = props.pagination.page;
  const start = Math.max(1, current - 2);
  const end = Math.min(total, start + 4);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
});

function pageLink(page: number) {
  return {
    path: route.path,
    query: { ...route.query, page: String(page) },
  };
}
</script>
