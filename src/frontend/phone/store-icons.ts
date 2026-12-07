const images = {
 appstore: ['#287cf4', '<path d="m14 35 17-27m-5 8 12 19M9 28h29m4 0h3" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/>'],
 tiktok: ['#15141d', '<path d="M28 11v21a6 6 0 1 1-6-6m6-15q2 7 10 8" transform="translate(-1.4 1.2)" fill="none" stroke="#42f5e3" stroke-width="4.6" stroke-linecap="round"/><path d="M28 11v21a6 6 0 1 1-6-6m6-15q2 7 10 8" transform="translate(1.4 -.5)" fill="none" stroke="#ff4779" stroke-width="4.6" stroke-linecap="round"/><path d="M28 11v21a6 6 0 1 1-6-6m6-15q2 7 10 8" fill="none" stroke="white" stroke-width="3.5" stroke-linecap="round"/>']
} as const;
export function storeIcon(id: keyof typeof images): string {
 const [background,body]=images[id];
 return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="${background}"/>${body}</svg>`);
}
