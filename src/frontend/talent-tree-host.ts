// The host may be a sandboxed Tavern iframe with no readable top-level URL.
// Do not use UA detection alone: a Tauri webview can present a desktop UA.
export function useNativeTalentTree(host: {
  self: object; top: object | null;
  navigator: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>;
  matchMedia?: (query: string) => { matches: boolean };
}) {
  return host.self !== host.top ||
    /Tauri|iPhone|iPad|iPod|Android/i.test(host.navigator.userAgent) ||
    (host.navigator.maxTouchPoints > 1 && /Macintosh/i.test(host.navigator.userAgent)) ||
    !!host.matchMedia?.('(pointer: coarse)').matches;
}
