// One daylight illustration per stop. Vite inlines each WebP into the offline card.
const plates = import.meta.glob<string>('../../assets/backgrounds/tsurumaki/*.webp',
  { eager: true, import: 'default', query: '?inline' });

export function estateBackdrop(id: string): string | undefined {
  if (!id.startsWith('tsurumaki-')) return;
  return plates['../../assets/backgrounds/tsurumaki/' + id.slice('tsurumaki-'.length) + '.webp'];
}
