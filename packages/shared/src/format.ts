export function formatRupiah(value: number): string {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(value))}`;
}

export function effectivePrice(product: {
  harga: number;
  hargaDiskon: number | null;
}): number {
  return product.hargaDiskon ?? product.harga;
}
