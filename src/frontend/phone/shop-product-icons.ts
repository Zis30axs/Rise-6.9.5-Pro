// Bundle the small SVGs with the phone UI, including in offline cards.
const icons = import.meta.glob<string>('../../../assets/shop-product-icons/online-*.svg', {
  eager: true, query: '?inline', import: 'default',
});

export function shopProductIcon(id: string): string | undefined {
  return icons[`../../../assets/shop-product-icons/${id}.svg`];
}
