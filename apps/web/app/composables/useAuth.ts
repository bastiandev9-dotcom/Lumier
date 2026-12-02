type AuthUser = {
  id: number;
  email?: string;
  name?: string;
  role?: string;
  status?: string;
  telepon?: string | null;
  avatar?: string | null;
} | null;

export function useAuth() {
  const user = useState<AuthUser>('auth-user', () => null);
  const loading = useState<boolean>('auth-loading', () => true);

  async function refresh() {
    try {
      const result = await useApi()<{ user: AuthUser }>('/auth/session');
      user.value = result.user;
    } catch {
      user.value = null;
    } finally {
      loading.value = false;
    }
  }

  async function login(email: string, password: string) {
    const csrf = await useApi()<{ csrfToken: string }>('/auth/csrf');
    const body = new URLSearchParams({
      csrfToken: csrf.csrfToken,
      email,
      password,
      redirect: 'false',
    });
    await useApi()('/auth/callback/credentials', {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    await refresh();
    if (!user.value) {
      throw new Error('Email atau password salah');
    }
    await useCart().merge();
  }

  async function logout() {
    const csrf = await useApi()<{ csrfToken: string }>('/auth/csrf');
    const body = new URLSearchParams({
      csrfToken: csrf.csrfToken,
      redirect: 'false',
    });
    await useApi()('/auth/signout', {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    user.value = null;
    await useCart().refresh();
  }

  return { user, loading, refresh, login, logout };
}
