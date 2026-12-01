export function imageUrl(path?: string | null): string {
  if (!path) {
    return '/assets/images/products/carolina.webp';
  }
  if (/^(https?:)?\/\//.test(path) || path.startsWith('/')) {
    return path;
  }
  return `/${path}`;
}
