import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, reactive, type App } from 'vue';
import SoyoLive2D from '../src/frontend/SoyoLive2D.vue';
import { createSoyoPortrait } from '../src/frontend/live2d-soyo-runtime';

const fake = vi.hoisted(() => ({ portraits: [] as any[] }));
vi.mock('../src/frontend/live2d-soyo-runtime', () => ({
  createSoyoPortrait: vi.fn(async () => {
    const portrait = { destroy: vi.fn(), resize: vi.fn(), setActive: vi.fn(), setEmotion: vi.fn(async () => true) };
    fake.portraits.push(portrait); return portrait;
  }),
}));
const mounted: App[] = [];
beforeEach(() => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); });
function mount(component: any, props: Record<string, unknown>) {
  const el = document.createElement('div'); document.body.append(el);
  const app = createApp({ render: () => h(component, props) }); mounted.push(app); app.mount(el); return el;
}
afterEach(() => {
  mounted.splice(0).forEach(app => app.unmount()); document.body.replaceChildren();
  fake.portraits = []; vi.restoreAllMocks(); vi.unstubAllGlobals();
});
describe('graphics failure and recovery', () => {
  it('does not initialize an invisible Live2D, and allows recovery after context loss', async () => {
    const props=reactive({active:false,speaker:'素世',emotion:'平静',refreshToken:0});
    const el=mount(SoyoLive2D,props); await new Promise(resolve=>setTimeout(resolve,30));
    expect(fake.portraits).toHaveLength(0);
    props.active=true; await vi.waitFor(()=>expect(fake.portraits).toHaveLength(1));
    const before=el.querySelector('canvas')!;
    before.dispatchEvent(new Event('webglcontextlost',{cancelable:true})); await nextTick();
    expect(el.querySelector('[data-live2d-status]')?.getAttribute('data-live2d-status')).toBe('error');
    expect(fake.portraits[0].destroy).toHaveBeenCalledTimes(1);
    props.refreshToken++; await vi.waitFor(()=>{ expect(fake.portraits).toHaveLength(2); expect(el.querySelector('[data-live2d-status]')?.getAttribute('data-live2d-status')).toBe('ready'); });
    expect(el.querySelector('canvas')).not.toBe(before);
  });
  it('discards a late Live2D load after the view was covered', async () => {
    let complete!: (value: Awaited<ReturnType<typeof createSoyoPortrait>>) => void;
    const late = { destroy: vi.fn(), resize: vi.fn(), setActive: vi.fn(), setEmotion: vi.fn(async () => true) };
    vi.mocked(createSoyoPortrait).mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }));
    const props = reactive({active: true, speaker: '素世', emotion: '平静'});
    const el = mount(SoyoLive2D, props);
    await vi.waitFor(() => expect(complete).toBeTypeOf('function'));
    props.active = false; await nextTick();
    complete(late);
    await vi.waitFor(() => expect(late.destroy).toHaveBeenCalledTimes(1));
    expect(late.resize).not.toHaveBeenCalled();
    expect(el.querySelector('[data-live2d-status]')?.getAttribute('data-live2d-status')).toBe('idle');
  });
  it('pauses Live2D while hidden, reuses the cached portrait on return, and destroys it on exit', async () => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const portrait = mount(SoyoLive2D, {active: true, speaker: '素世', emotion: '平静'});
    await vi.waitFor(() => { expect(fake.portraits).toHaveLength(1); expect(portrait.querySelector('[data-live2d-status]')?.getAttribute('data-live2d-status')).toBe('ready'); });
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange')); await nextTick();
    expect(fake.portraits[0].setActive).toHaveBeenLastCalledWith(false);
    expect(fake.portraits[0].destroy).not.toHaveBeenCalled();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => {
      expect(portrait.querySelector('[data-live2d-status]')?.getAttribute('data-live2d-status')).toBe('ready');
    });
    expect(fake.portraits).toHaveLength(1);
    expect(fake.portraits[0].setActive).toHaveBeenLastCalledWith(true);
    mounted.at(-1)!.unmount(); mounted.pop();
    expect(fake.portraits[0].destroy).toHaveBeenCalledTimes(1);
  });
});
