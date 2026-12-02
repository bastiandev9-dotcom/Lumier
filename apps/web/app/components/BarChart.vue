<template>
  <div class="chart-wrap">
    <canvas ref="canvasRef" />
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  labels: string[];
  values: number[];
  formatValue?: (value: number) => string;
  color?: string;
}>();

const canvasRef = ref<HTMLCanvasElement | null>(null);
let chart: any = null;

const barColor = props.color || '#c9a227';

function format(value: number) {
  return props.formatValue ? props.formatValue(value) : String(value);
}

async function render() {
  if (!canvasRef.value) return;

  const module = await import('chart.js/auto');
  const Chart = module.default;

  if (chart) {
    chart.data.labels = props.labels;
    chart.data.datasets[0].data = props.values;
    chart.update();
    return;
  }

  chart = new Chart(canvasRef.value, {
    type: 'bar',
    data: {
      labels: props.labels,
      datasets: [
        {
          label: 'Total',
          data: props.values,
          backgroundColor: barColor,
          borderRadius: 6,
          maxBarThickness: 46,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context: any) => ` ${format(Number(context.raw ?? 0))}`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: (value: any) => format(Number(value)),
          },
        },
        x: {
          grid: { display: false },
        },
      },
    },
  });
}

onMounted(render);
watch(() => [props.labels, props.values], render, { deep: true });
onBeforeUnmount(() => {
  chart?.destroy();
  chart = null;
});
</script>

<style scoped>
.chart-wrap {
  position: relative;
  width: 100%;
  height: 280px;
}
</style>
