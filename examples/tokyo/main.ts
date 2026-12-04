import { createApp, defineComponent, h, reactive } from 'vue';
import WorldMap from '../../src/frontend/MapView.vue';
import { createInitialState, reduceState } from '../../src/runtime/model';
import type {
  ShellModel,
  ShellActions,
  WorldAction,
} from '../../src/frontend/types';
import { setMapMode } from '../../src/frontend/flat-map/preference';
import type { SandboxPackApi } from '../../src/runtime/sandbox-pack';
import style from './viewer.css?inline';

// The sandbox files are part of this page: always on, nothing to install.
(globalThis as typeof globalThis & { __UC_SANDBOX__?: SandboxPackApi }).__UC_SANDBOX__ = {
  status: () => ({ installed: true, enabled: true, hydrating: false, generation: 0, bundled: true }),
  async restore() {},
  subscribe: () => () => {},
  async install() {},
  async setEnabled() {},
  async remove() {},
  async getAsset() { throw new Error('embedded'); },
};
setMapMode('3d');

const key = 'unread-city-tokyo-diorama-v1';
function initial() {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const s = JSON.parse(raw);
      if (s.clock && s.scene && s.locationId) return s;
    }
  } catch {}
  return createInitialState();
}
const model = reactive({
  state: initial(),
  busy: false,
  notice: '',
}) as ShellModel;
const actions = {
  dispatch(action: WorldAction) {
    try {
      model.state = reduceState(model.state, action);
      model.notice = '';
      try {
        localStorage.setItem(key, JSON.stringify(model.state));
      } catch {}
    } catch (e) {
      model.notice = e instanceof Error ? e.message : String(e);
    }
  },
} as ShellActions;
const css = document.createElement('style');
css.textContent = style;
document.head.append(css);
createApp(
  defineComponent({
    setup() {
      return () =>
        h('main', { class: 'tokyo-atlas' }, [
          h('header', { class: 'atlas-mast' }, [
            h('div', { class: 'atlas-brand' }, [
              h('i', { 'aria-hidden': 'true' }, '東'),
              h('div', [
                h('strong', '未读之城'),
                h('small', 'TOKYO CITY ATLAS'),
              ]),
            ]),
            h(
              'div',
              { class: 'atlas-clock' },
              '第 ' +
                model.state.clock.day +
                ' 天　' +
                String(model.state.clock.hour).padStart(2, '0') +
                '∶' +
                String(model.state.clock.minute).padStart(2, '0')
            ),
          ]),
          h(WorldMap, { model, actions, tokyoOnly: true }),
          model.notice ? h('p', { role: 'status' }, model.notice) : null,
        ]);
    },
  })
).mount('#app');
