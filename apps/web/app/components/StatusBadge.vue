<template>
  <span class="status-badge" :class="`status-${status}`">{{ label }}</span>
</template>

<script setup lang="ts">
const props = defineProps<{ status: string }>();
const label = computed(() => props.status.charAt(0).toUpperCase() + props.status.slice(1));
</script>
