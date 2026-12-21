import { mountShell, type ShellHandle } from './lifecycle';
import { resolveShellHost } from './host-window';
import { createTavernBridge } from '../runtime/bridge';
import { createDemoHost, openDemoStorage } from './demo';
import { bindShellViewport, type ShellViewportLease } from './shell-viewport';
import viewportCss from './shell-viewport.css?inline';

const ENTRY = '进入未读之城';
const RESTORE = '恢复原生界面';
type HostWindow = Window & { __unreadCityShell?: { open(): void; dispose(): void } };
type HelperWindow = Window & {
  eventOn?: (event: string, callback: () => void) => unknown;
  eventRemoveListener?: (event: string, callback: () => void) => void;
  getButtonEvent?: (name: string) => string;
  /** Set only by agent-edition/helper.html before this script loads. */
  __unreadCityAgentHook?: (api: {
    getShell(): ShellHandle | undefined;
    close(): void;
    open(): void;
  }) => void;
};

function bootstrap() {
  const owner = window as HelperWindow;
  const resolved = resolveShellHost(owner);
  if (!resolved) {
    console.error('[UnreadCity] 无法访问同源酒馆宿主，保留原生界面。');
    return;
  }
  const host = resolved.host as HostWindow;
  const demo = resolved.demo ? createDemoHost(openDemoStorage(resolved.host), { parcelOpening: true }) : null;
  let shell: ShellHandle | undefined;
  let shutDown = false;
  let launchSequence = 0;
  const ownerFrame = owner === host ? null : owner.frameElement;
  let feedbackNode: HTMLElement | undefined;
  let feedbackTimer: number | undefined;
  host.__unreadCityShell?.dispose();

  function clearFeedback() {
    feedbackNode?.remove(); feedbackNode = undefined;
    if (feedbackTimer !== undefined) host.clearTimeout(feedbackTimer);
    feedbackTimer = undefined;
  }

  function feedback(text: string) {
    clearFeedback();
    if (demo) {
      const target = host.document.getElementById('unread-city-feedback');
      if (target) target.textContent = text;
    } else if (text) {
      // A short native notification; no card text or model output is interpreted as HTML.
      const note = host.document.createElement('div');
      note.setAttribute('role', 'status');
      note.textContent = text;
      note.style.cssText = 'position:fixed;right:16px;bottom:24px;z-index:2147483646;max-width:360px;padding:14px;border:1px solid #b7b6a5;background:#fff8e6;color:#263c39;font:14px system-ui;white-space:pre-wrap;';
      host.document.body.append(note);
      feedbackNode = note;
      feedbackTimer = host.setTimeout(clearFeedback, 7000);
    }
  }

  function open() {
    if (shutDown || shell) return;
    clearFeedback();
    const sequence = ++launchSequence;
    let bridge;
    let mounted: ShellHandle | undefined;
    let viewport: ShellViewportLease | undefined;
    try {
      bridge = demo ? demo.createBridge() : createTavernBridge(owner);
      if (!bridge) { feedback('未检测到兼容的 Tavern-Helper 或单人聊天。请先安装助手并打开角色聊天；原生界面保持可用。'); return; }
      Object.assign(bridge, { reopen: open });
      let exitedDuringMount = false;
      mounted = mountShell(host, owner, bridge, reason => {
        exitedDuringMount = true;
        viewport?.dispose(); viewport = undefined;
        // Invalidate any reference immediately even on synchronous Vue mount failure.
        if (sequence === launchSequence) shell = undefined;
        if (ownerFrame && !ownerFrame.isConnected) shutdown();
        else if (!shutDown) feedback(reason);
      });
      if (!exitedDuringMount) {
        viewport = bindShellViewport(host, viewportCss);
        shell = mounted;
        // Dev-only. The player bundle never sets this hook, and it adds no UI.
        if (!demo && typeof owner.__unreadCityAgentHook === 'function') {
          try { owner.__unreadCityAgentHook({ getShell: () => shell, close: restore, open }); }
          catch (error) { console.error('[UnreadCity] agent hook', error); }
        }
      }
    } catch (error) {
      viewport?.dispose();
      if (mounted) mounted.dispose();
      else bridge?.dispose();
      shell = undefined;
      feedback(error instanceof Error ? error.message : '启动失败，已恢复原生界面。');
    }
  }
  const restore = () => { shell?.dispose(); shell = undefined; };
  const removers: (() => void)[] = [];
  if (!demo && owner.eventOn && owner.getButtonEvent && owner.eventRemoveListener) {
    for (const [name, callback] of [[ENTRY, open], [RESTORE, restore]] as const) {
      const event = owner.getButtonEvent(name);
      owner.eventOn(event, callback);
      removers.push(() => owner.eventRemoveListener?.(event, callback));
    }
  }
  function shutdown() {
    if (shutDown) return;
    shutDown = true;
    restore();
    clearFeedback();
    for (const remove of removers) remove();
    owner.removeEventListener('pagehide', shutdown);
    if (host.__unreadCityShell?.dispose === shutdown) delete host.__unreadCityShell;
  }
  host.__unreadCityShell = { open, dispose: shutdown };
  owner.addEventListener('pagehide', shutdown);

  if (demo) {
    const doc = host.document;
    const enter = doc.getElementById('enter-city');
    enter?.addEventListener('click', open);
    removers.push(() => enter?.removeEventListener('click', open));
    const select = doc.getElementById('demo-chat') as HTMLSelectElement;
    const slotNames: Record<string,string> = { 'demo-a': 'A', 'demo-b': 'B', 'demo-c': 'C' };
    const currentSlot = () => slotNames[demo.current()] ?? 'A';
    const showChat = () => {
      select.value = demo.current();
      const label = doc.getElementById('demo-session');
      if (label) label.textContent = `当前：演示聊天 ${currentSlot()}`;
    };
    const switchChat = () => { demo.switchChat(select.value); showChat(); };
    if (!Array.from(select.options).some(option => option.value === demo.current())) demo.switchChat('demo-a');
    showChat();
    select.addEventListener('change', switchChat);
    removers.push(() => select.removeEventListener('change', switchChat));
    const toggle = () => { if (select.options.length > 1) select.selectedIndex = (select.selectedIndex + 1) % select.options.length; switchChat(); };
    const switchButton = doc.getElementById('demo-switch');
    switchButton?.addEventListener('click', toggle);
    removers.push(() => switchButton?.removeEventListener('click', toggle));
    const fail = () => { demo.failNext(); feedback('下一次行动将模拟失败，进度保持不变。'); };
    const failButton = doc.getElementById('demo-failure');
    failButton?.addEventListener('click', fail);
    removers.push(() => failButton?.removeEventListener('click', fail));
    const reset = () => {
      const name = `演示聊天 ${currentSlot()}`;
      if (!host.confirm(`清空${name}的进度并重新开始？清空后无法找回。`)) return;
      restore(); demo.clear(); feedback(`${name}的进度已清空。`);
    };
    const resetButton = doc.getElementById('demo-reset');
    resetButton?.addEventListener('click', reset);
    removers.push(() => resetButton?.removeEventListener('click', reset));
  }
  // User enables a character script first; then it may mount only after validation.
  open();
}

bootstrap();
