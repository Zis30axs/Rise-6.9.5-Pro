import { ref, watch } from 'vue';
import { backupImageCandidates, onlineImageCandidates, selectOnlineImage } from './online-image-search';

/** Share lazy failover between feed posts and short videos. Unmounted or replaced items stay silent. */
export function useOnlineImage(id: () => string, topic: () => string | undefined) {
  const photo = ref<string>();
  const ready = ref(false);
  let next: (() => void) | undefined;

  watch([id, topic], ([itemId, query], _, onCleanup) => {
    ready.value = false;
    photo.value = undefined;
    next = undefined;
    if (!query) return;
    let stale = false;
    onCleanup(() => { stale = true; next = undefined; });

    function show(urls: string[], backup: boolean) {
      if (stale || !urls.length) return;
      const first = selectOnlineImage(urls, itemId);
      const alternatives = urls.filter(url => url !== first);
      photo.value = first;
      next = () => {
        ready.value = false;
        photo.value = alternatives.shift();
        if (photo.value) return;
        next = undefined;
        if (!backup) void backupImageCandidates(query, urls).then(more => show(more, true));
      };
    }
    void onlineImageCandidates(query).then(urls => show(urls, false));
  }, { immediate: true });

  function failed(event: Event) {
    if ((event.currentTarget as HTMLImageElement).src === photo.value) next?.();
  }
  function loaded(event: Event) {
    if ((event.currentTarget as HTMLImageElement).src === photo.value) ready.value = true;
  }
  return { photo, ready, failed, loaded };
}
