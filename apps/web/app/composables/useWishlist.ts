export function useWishlist() {
  const items = useState<any[]>('wishlist', () => []);

  async function refresh() {
    const result = await useApi()<{ wishlist: any[] }>('/wishlist');
    items.value = result.wishlist;
  }

  async function toggle(productId: number) {
    const result = await useApi()<{ wishlisted: boolean }>('/wishlist', {
      method: 'POST',
      body: { productId },
    });
    await refresh();
    return result.wishlisted;
  }

  async function remove(productId: number) {
    await useApi()(`/wishlist/${productId}`, { method: 'DELETE' });
    await refresh();
  }

  function has(productId: number) {
    return items.value.some((item) => item.product?.productId === productId);
  }

  return { items, refresh, toggle, remove, has };
}
