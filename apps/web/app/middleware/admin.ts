export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth();
  if (auth.loading.value) {
    await auth.refresh();
  }
  if (!auth.user.value) {
    return navigateTo(`/admin/login?redirect=${encodeURIComponent(to.fullPath)}`);
  }
  if (auth.user.value.role !== 'admin') {
    return navigateTo('/');
  }
});
