type CartItem = {
  id: number;
  cartIds: number[];
  productId: number;
  variantId: number | null;
  qty: number;
  hargaSatuan: number;
  catatan: string | null;
  subtotal: number;
  product: any;
  variant: any;
};

type CartState = {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
};

export function useCart() {
  const cart = useState<CartState>('cart', () => ({
    items: [],
    totalItems: 0,
    subtotal: 0,
  }));
  const lastPromo = useState<any>('cart-promo', () => null);

  async function refresh() {
    cart.value = await useApi()('/cart');
  }

  async function addItem(input: {
    productId: number;
    variantId?: number | null;
    qty?: number;
    catatan?: string | null;
  }) {
    cart.value = await useApi()('/cart/items', {
      method: 'POST',
      body: {
        productId: input.productId,
        variantId: input.variantId ?? null,
        qty: input.qty ?? 1,
        catatan: input.catatan ?? null,
      },
    });
  }

  async function updateQty(itemId: number, qty: number) {
    cart.value = await useApi()(`/cart/items/${itemId}`, {
      method: 'PATCH',
      body: { qty },
    });
  }

  async function removeItem(itemId: number) {
    cart.value = await useApi()(`/cart/items/${itemId}`, { method: 'DELETE' });
  }

  async function clear() {
    cart.value = await useApi()('/cart', { method: 'DELETE' });
  }

  async function applyPromo(kode: string) {
    const result = await useApi()('/cart/promo', {
      method: 'POST',
      body: { kode },
    });
    lastPromo.value = result;
    return result;
  }

  async function merge() {
    cart.value = await useApi()('/cart/merge', { method: 'POST', body: {} });
  }

  return {
    cart,
    lastPromo,
    refresh,
    addItem,
    updateQty,
    removeItem,
    clear,
    applyPromo,
    merge,
  };
}
