export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth();
  if (auth.loading.value) {
    await auth.refresh();
  }
  const isLoginPage = to.path === '/admin/login';

  if (!auth.user.value) {
    if (isLoginPage) return;
    return navigateTo(`/admin/login?redirect=${encodeURIComponent(to.fullPath)}`);
  }
  if (auth.user.value.role !== 'admin') {
    if (isLoginPage) return;
    return navigateTo('/');
  }
});
