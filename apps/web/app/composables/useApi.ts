type ApiOptions = Parameters<typeof $fetch>[1] & {
  baseURL?: string;
};

export function useApi() {
  const config = useRuntimeConfig();
  const requestFetch = useRequestFetch();
  const base = config.public.apiBase as string;

  return async <T = unknown>(path: string, options: ApiOptions = {}): Promise<T> => {
    const fetcher = (import.meta.server ? requestFetch : $fetch) as typeof $fetch;
    return fetcher<T>(path, {
      baseURL: base,
      credentials: 'include',
      ...options,
      headers: {
        ...(options.headers ?? {}),
      },
    });
  };
}
