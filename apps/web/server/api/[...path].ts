export default defineEventHandler((event) => {
  const base = useRuntimeConfig(event).apiInternalBase;
  return proxyRequest(event, `${base}${event.path}`, {
    fetchOptions: { redirect: 'manual' },
  });
});
