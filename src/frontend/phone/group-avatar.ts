/** Built-in chat groups reuse local band icons. Other groups use small offline emblems. */
const bandIcons = new Map([
  ['poppin-party', 'band:poppin-party'],
  ['sumimi', 'band:sumimi'],
  ['mygo-band', 'band:mygo'],
  ['ave-mujica', 'band:avemujica'],
]);

const svg = (background: string, mark: string) => 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">' +
  '<rect width="48" height="48" rx="24" fill="' + background + '"/>' + mark + '</svg>',
);

const quintet = svg('#f9e8f2',
  '<circle cx="24" cy="24" r="12" fill="none" stroke="#c78fa8" stroke-width="2"/>' +
  '<circle cx="24" cy="12" r="5" fill="#ca689d"/><circle cx="35.5" cy="20.5" r="5" fill="#687caf"/>' +
  '<circle cx="31" cy="33.7" r="5" fill="#e2a44f"/><circle cx="17" cy="33.7" r="5" fill="#6b9f86"/>' +
  '<circle cx="12.5" cy="20.5" r="5" fill="#9769aa"/>');

const majo = svg('#3c2e53',
  '<path fill="#fae7bb" d="M28 9a15 15 0 1 0 11 24A14 14 0 0 1 28 9Z"/>' +
  '<path fill="#e6a9ce" d="M35 9l1.8 4.1 4.2 1.7-4.2 1.7L35 21l-1.8-4.5-4.2-1.7 4.2-1.7z"/>');
const people = '<g fill="white"><circle cx="18.5" cy="18" r="5"/><circle cx="30.5" cy="17" r="4.2" opacity=".75"/>' +
  '<path d="M8 34v-2a10.5 10.5 0 0 1 21 0v2zm22.7 0v-2a12 12 0 0 0-2.6-7.4A8 8 0 0 1 40 31v3z" opacity=".92"/></g>';

/** key is a stable group ID, not its mutable name or player-supplied data for use inside the SVG. */
export function handsetGroupAvatar(key: string, avatars: Readonly<Record<string, string>>): string {
  const id = key.startsWith('group:') ? key.slice(6) : key;
  const band = bandIcons.get(id);
  if (band && avatars[id]) return avatars[id]!;
  if (band && avatars[band]) return avatars[band]!;
  if (id === 'watanare-quintet') return quintet;
  if (id === 'majo-circle') return majo;
  let hue = 172;
  for (let i=0;i<id.length;i++) hue = (hue*31 + id.charCodeAt(i)) % 360;
  return svg('hsl(' + hue + ' 37% 42%)',people);
}
