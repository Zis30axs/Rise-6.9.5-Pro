const images = {
 radio: ['#e96c45', '<g fill="none" stroke="#fff5df" stroke-width="3.2" stroke-linecap="round"><path d="M10 29v-5a14 14 0 0 1 28 0v5"/><rect x="9" y="24" width="6" height="12" rx="2"/><rect x="33" y="24" width="6" height="12" rx="2"/></g>'],
 snapbook: ['#f3e5c9','<path d="M7 17h9l3-4h10l4 4h8v19H7z" fill="#55867c"/><circle cx="24" cy="26" r="7" fill="#304b48" stroke="#efe3ca" stroke-width="2.5"/><path d="M34 20h4" stroke="#efe3ca" stroke-width="2"/>'],
 appstore: ['#287cf4', '<path d="m14 35 17-27m-5 8 12 19M9 28h29m4 0h3" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/>'],
 tiktok: ['#15141d', '<path d="M28 11v21a6 6 0 1 1-6-6m6-15q2 7 10 8" transform="translate(-1.4 1.2)" fill="none" stroke="#42f5e3" stroke-width="4.6" stroke-linecap="round"/><path d="M28 11v21a6 6 0 1 1-6-6m6-15q2 7 10 8" transform="translate(1.4 -.5)" fill="none" stroke="#ff4779" stroke-width="4.6" stroke-linecap="round"/><path d="M28 11v21a6 6 0 1 1-6-6m6-15q2 7 10 8" fill="none" stroke="white" stroke-width="3.5" stroke-linecap="round"/>']
} as const;
export function storeIcon(id: keyof typeof images): string {
 const [background,body]=images[id];
 return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="${background}"/>${body}</svg>`);
}
