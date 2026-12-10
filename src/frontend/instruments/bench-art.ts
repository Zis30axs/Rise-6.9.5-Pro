const images = import.meta.glob<string>('./art/*.webp', {
  eager: true,
  import: 'default',
  query: '?inline',
});

export function benchImage(name: string): string {
  return images[`./art/${name}.webp`];
}
