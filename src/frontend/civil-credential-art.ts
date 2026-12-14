/** Original, local illustrations. No IDs, names or card numbers go into an image. */
const svg = (w: number, h: number, body: string) =>
  'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`,
  );
const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');

// Five split petals with a star at the centre. The mark belongs to the city, not an actual issuing authority.
const bloom = (color: string) => `<g fill="${color}">
  ${repeat(5, i => `<path transform="rotate(${72 * i})" d="M0 -6C-3 -16 -21 -17 -10 -37L-4 -42 0 -36 4 -42 10 -37C21 -17 3 -16 0 -6ZM-1 -14 -2 -29 0 -33 2 -29 1 -14Z" fill-rule="evenodd"/>`)}
  <path d="M0 -7 2 -2 7 -2 3 1 4 6 0 3 -4 6 -3 1 -7 -2 -2 -2Z"/>
</g>`;
const blossom = (x: number, y: number, scale: number, angle: number, color: string) =>
  `<g transform="translate(${x} ${y})rotate(${angle})scale(${scale})">${bloom(color)}</g>`;

const emblem = svg(100, 100, `<g transform="translate(50 50)">
  <circle r="48" fill="none" stroke="#f6e4b6" stroke-width="2.25"/>
  <circle r="44" fill="none" stroke="#f6e4b6" stroke-width="1.25" stroke-dasharray="1 3"/>
  ${bloom('#fff3cc')}</g>`);

const hologram = svg(128, 128, `<g transform="translate(64 64)" fill="none">
  <circle r="61" stroke="#345573" stroke-width="2.4"/><circle r="58" stroke="white" stroke-width="1.3"/>
  <circle r="54" stroke="#275e71" stroke-dasharray="2.3 3" stroke-width="4"/>
  <circle r="48" stroke="white" stroke-width="2"/>
  ${repeat(24, i => `<ellipse rx="17" ry="46" transform="rotate(${7.5 * i})" stroke="#153c61" opacity=".34" stroke-width=".8"/>`)}
  <circle r="35" fill="#ffffff44" stroke="white" stroke-width="1.25"/>
  <g transform="scale(.8)">${blossom(1, 2, 1, 0, 'white')}${bloom('#235269')}</g></g>`);

const chip = svg(150, 116, `<defs>
  <linearGradient id="c" x1="0" y1="1" x2=".9" y2=".05"><stop stop-color="#a6753f"/><stop offset=".23" stop-color="#fde7aa"/><stop offset=".5" stop-color="#c59552"/><stop offset=".72" stop-color="#f9e1a5"/><stop offset=".89" stop-color="#fff3ca"/><stop offset="1" stop-color="#bc8d46"/></linearGradient>
  <pattern id="grain" width="4" height="2" patternUnits="userSpaceOnUse"><path d="M0 0H4" stroke="#fffbe9" opacity=".53" stroke-width=".8"/></pattern>
  <path id="w" d="M0 30H40L56 46V70L40 86H0M0 58H56M150 30H110L94 46V70L110 86H150M94 58H150M40 0V30M40 86V116M110 0V30M110 86V116M56 46V22L65 13H85L94 22V46M56 70V94L65 103H85L94 94V70M56 46H94M56 70H94"/>
  </defs><rect x="1" y="1" width="148" height="114" rx="16" fill="url(#c)" stroke="#825b33" stroke-width="2"/>
  <rect x="3" y="3" width="144" height="110" rx="14" fill="url(#grain)" stroke="#ffefbe" stroke-width="2"/>
  <g fill="none"><use href="#w" y="1.6" stroke="#ffefc7" stroke-width="3"/><use href="#w" stroke="#785932" stroke-width="2.2"/></g>`);

function rosette(x: number, y: number, size: number, color: string) {
  return `<g fill="none" stroke="${color}" stroke-width="1.15" transform="translate(${x} ${y})scale(${size})">
    ${repeat(35, i => `<path transform="rotate(${i * 360 / 35})" d="M-18 -41C-116 -102 -71 -147 0 -162C71 -147 116 -102 18 -41S-40 -6 -18 -41Z"/>`)}
    ${repeat(24, i => `<ellipse rx="26" ry="96" transform="rotate(${i * 7.5})"/>`)}
  </g>`;
}

function underprint(reverse: boolean) {
  const colors = reverse ? ['#016e87','#895079'] : ['#ac4167','#037867'];
  return svg(856, 540, `<defs>
    <pattern id="r" width="30" height="17.32" patternUnits="userSpaceOnUse"><path d="M0 0 15 8.66 30 0M0 17.32 15 8.66 30 17.32M0 0V17.32M15 0V17.32" fill="none" stroke="#4a876d" stroke-width=".6"/></pattern>
    <linearGradient id="st" x1=".05" y1="0" x2=".95" y2="0"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient>
    <path id="wave" d="M-80 115Q140 -30 323 97T651 107T1008 71"/>
    <path id="ridge" d="M-80 31Q190 101 296 32T595 20T956 4"/>
    </defs>
    <rect width="856" height="540" fill="url(#r)" opacity=".16"/>
    <g opacity=".23">${rosette(49, 343, 1.43, colors[0]!)}${rosette(776, 89, 1.37, colors[1]!)}</g>
    <g fill="none" stroke="url(#st)" stroke-width="1.25" opacity=".27">
      ${repeat(36, i => `<use href="#wave" transform="translate(${i * 2 - 78} ${i * 3.5 + 291})"/>`)}
      ${repeat(31, i => `<use href="#ridge" transform="translate(${45 - i * 3} ${i * 4.5 + 46})"/>`)}
    </g>
    <g opacity=".16">${blossom(795, 339, 1, 20, colors[0]!)}${blossom(751, 290, .48, 60, colors[0]!)}${blossom(827, 261, .32, 30, colors[0]!)}</g>
    <g opacity=".44" fill="none" stroke="url(#st)">
      <rect x="8" y="8" width="840" height="524" rx="26" stroke-width="2"/>
      <rect x="13" y="13" width="830" height="514" rx="22" stroke-width="1" stroke-dasharray="2 3"/>
    </g>`);
}

// A river in blue hour. The rail bridge and tower are also engraved into the reverse.
function riverside() {
  const towers = repeat(38, i => {
    const x = 24 * i - 8, h = 21 + (i * 59 + i * i * 7) % 81;
    return `<path d="M${x} 215v-${h}h25v${h}" fill="${i % 2 ? '#145563' : '#184854'}" stroke="#8ac5ae" stroke-width=".55"/>
      <path d="M${x + 5} ${119 + (96 - h)}v${h - 8}m7 0v-${h - 8}m7 0v${h - 8}" stroke="${i % 3 ? '#efca87' : '#78b2ad'}" stroke-width="3" stroke-dasharray="${i % 3 + 1} ${i % 4 + 4}" opacity=".78"/>`;
  });
  const reflection = repeat(61, i =>
    `<path d="M${(i * 43) % 900} ${225 + (i * 57 % 83)}h${12 + i * 17 % 42}" stroke="${i % 5 === 1 ? '#ffdc9a' : '#6baba6'}" stroke-width="${i % 3 + .65}" opacity=".${i % 4 + 1}"/>`);
  return svg(900, 320, `<defs>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#316671"/><stop offset="1" stop-color="#082e39" stop-opacity=".02"/></linearGradient>
    <linearGradient id="fog"><stop stop-color="#cce6ce" stop-opacity=".1"/><stop offset=".56" stop-color="#cce6ce" stop-opacity=".48"/><stop offset="1" stop-color="#cce6ce" stop-opacity=".02"/></linearGradient>
    <pattern id="rail" width="12" height="10" patternUnits="userSpaceOnUse"><path d="M0 0V10M6 0V10" stroke="#f8dc9b" stroke-width="1.1"/></pattern>
    <g id="arch" fill="none" stroke="#74a9a1" stroke-width="2">
      <path d="M0 124Q88 -35 176 124M0 132Q88 -27 176 132M0 136H176" />
      <path d="M24 94V124M46 70V124M68 54V124M88 49V124M108 54V124M130 70V124M152 94V124"/>
      <path d="M-10 125V158H9V125" fill="#113f4b" stroke="none"/>
    </g>
    <g id="tower" fill="none" stroke="#ffcb87" stroke-linejoin="round">
      <path d="M0 0V36M-2 22H2M-3 27H3M-4 32H4" stroke-width="2"/>
      <path d="M-6 79 -2 33H2L6 79M-12 123 -5 83H5L12 123M-31 188Q-15 151 -12 130H12Q15 151 31 188M-24 182Q0 131 24 182M-9 105 9 93M9 105 -9 93M-12 123 10 106M12 123 -10 106M-13 136 15 146M13 136 -15 146M-16 147 20 157M16 147 -20 157" stroke-width="2.4"/>
      <path d="M-8 80H8M-15 125H15" stroke-width="7"/><circle r="3" fill="#fff9cc"/>
    </g>
  </defs>
  <path d="M0 134 Q188 103 311 154 406 137 482 130L553 106 604 80 637 78 696 110 843 152H900V217H0Z" fill="url(#fog)"/>
  <path d="M554 106 604 80 637 78 677 102 644 91 651 98 616 87 601 96 602 89 576 102 589 92" fill="#e8ece3" opacity=".4"/>
  <g opacity=".56">${towers}</g>
  <use href="#tower" x="105" y="23"/>
  <path d="M0 202H900V320H0Z" fill="url(#water)"/>
  ${reflection}
  <g transform="translate(0 77)">
    <path d="M0 119H900V128H0Z" fill="url(#rail)"/>
    ${repeat(6, i => `<use href="#arch" x="${i * 176 - 67}"/>`)}
    <path d="M0 120H900" stroke="#e3c390" stroke-width="2"/>
    <path d="M0 129H900" stroke="#103641" stroke-width="7"/>
    <path d="M0 126H900" stroke="#ecdfb7" stroke-width="1.1"/>
    <path d="M0 129H900" stroke="#ffd588" stroke-width="2" stroke-dasharray="5 24"/>
  </g>`);
}

function artwork() {
  return { emblem, hologram, chip, front: underprint(false), back: underprint(true), river: riverside() };
}
let cache: ReturnType<typeof artwork> | undefined;
export const civilArt = () => cache ??= artwork();
