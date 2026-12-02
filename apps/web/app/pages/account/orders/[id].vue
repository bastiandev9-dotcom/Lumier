<template>
  <div />
</template>

<script setup lang="ts">
const route = useRoute();
await navigateTo(`/user/orders/${encodeURIComponent(String(route.params.id))}`, { replace: true });
</script>
