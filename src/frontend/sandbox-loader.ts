import { defineAsyncComponent, defineComponent, h, onMounted, ref, type Component } from 'vue';
import { abandonSandbox } from './flat-map/preference';
import { loadAtlasData } from './sandbox-assets';

/** The shell sheet stays last, so its rules keep winning over the sandbox styles. */
function installStyle(anchor: Element, css: string) {
  const root = anchor.getRootNode();
  const place = root.nodeType === 9 ? (root as Document).head : root as ShadowRoot;
  if (place.querySelector('style[data-sandbox-style]')) return;
  const style = anchor.ownerDocument.createElement('style');
  style.dataset.sandboxStyle = '';
  style.textContent = css;
  place.prepend(style);
}

/** Sandbox code, styles and data are read only when a sandbox view is first shown. */
function sandboxView(load: () => Promise<Component>) {
  return defineAsyncComponent({
    loader: async () => {
      const [{ default: css }, view] = await Promise.all([import('./sandbox.css?inline'), load()]);
      return defineComponent({
        inheritAttrs: false,
        setup(_, { attrs }) {
          const styled = ref(false);
          const anchor = ref<HTMLElement>();
          onMounted(() => { installStyle(anchor.value!, css); styled.value = true; });
          return () => styled.value ? h(view, attrs) : h('span', { ref: anchor, hidden: true });
        },
      });
    },
    errorComponent: { render: () => null },
    onError(error, _retry, fail) {
      console.warn('[UnreadCity] 立体地图不可用，改用二维地图', error);
      abandonSandbox();
      fail();
    },
  });
}
export const SandboxMap = sandboxView(async () => {
  await loadAtlasData();
  return (await import('./WorldMap.vue')).default;
});
export const SandboxCity = sandboxView(async () => (await import('./CitySandboxScene.vue')).default);
