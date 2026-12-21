import { getNovelBackground, novelBackgroundPhase } from './novel-backgrounds';
import { getCampusInterior } from '../runtime/campus-interiors';
import { downtownArtPack } from './generated/downtown-art';
import { getDowntownArtBackground, nearToyokawaEntrance } from './downtown-art-runtime';
import { errorMessage } from './error-message';
import { ucLabel, ucFrame } from '../runtime/save-slots.js';
export function ucShowShelf(doc, root, shelf, entry, world, locked, restart) {
  const el = (tag, cls, text) => { const x = doc.createElement(tag); if (cls)
    x.className = cls; if (text != null)
    x.textContent = text; return x; };
  const modal = el('dialog', 'uc-save');
  modal.setAttribute('data-uc-shelf', '');
  modal.setAttribute('data-shell-native-dialog', '');
  modal.setAttribute('aria-label', '存档与分支');
  let busy = false, tab = entry ? 'fork' : 'save', page = 0, rows = [], detail = false, highlight, requested = entry;
  const close = () => { if (!busy) {
    modal.close();
    modal.remove();
  } };
  modal.addEventListener('cancel', e => { e.preventDefault(); if (!busy)
    detail ? render() : close(); });
  modal.onkeydown = e => { if (e.key === 'Escape' || e.key === 'Tab')
    e.stopPropagation(); };
  const status = el('div', 'us-msg');
  status.setAttribute('role', 'status');
  const say = (text, bad = false) => { status.toggleAttribute('data-error', bad); status.textContent = text || ''; };
  async function act(fn) {
    if (busy)
      return;
    if (locked()) {
      say('请等正在进行的操作结束。', true);
      return;
    }
    busy = true;
    modal.setAttribute('aria-busy', 'true');
    try {
      await fn();
    }
    catch (err) {
      say(err?.name === 'QuotaExceededError' ? '本机存储空间不足，原存档保留。' : errorMessage(err), true);
    }
    finally {
      busy = false;
      modal.removeAttribute('aria-busy');
    }
  }
  function button(title, fn, cls = '') {
    const x = el('button', cls, title);
    x.type = 'button';
    x.onclick = () => { if (!busy)
      fn(); };
    return x;
  }
  function image(frame) {
    const img = el('img');
    img.alt = '';
    img.decoding = 'async';
    try {
      const { locationId, hour, scene } = frame;
      const door = locationId === 'downtown' && nearToyokawaEntrance(scene, getCampusInterior('toyokawa-house')?.entrance);
      const art = getDowntownArtBackground(downtownArtPack, { locationId, phase: novelBackgroundPhase(hour), atHouseEntrance: door }) ?? getNovelBackground(locationId, hour, scene);
      if (art?.src) {
        img.onerror = () => img.remove();
        img.src = art.src;
      }
    }
    catch { }
    return img;
  }
  const here = { frame: ucFrame(world), time: ucLabel(world), name: shelf.line.name, excerpt: world.story.at(-1)?.text?.slice(0, 98) || '' };
  const header = el('div', 'us-header'), title = el('div'), body = el('div', 'us-inner');
  title.append(el('small', '', '✦  STORY FILE'), el('h2', '', '存档与分支'));
  const x = button('×', close, 'us-x');
  x.setAttribute('aria-label', '关闭存档');
  header.append(image(here.frame), title, el('span', 'us-current', shelf.line.name), x);
  modal.append(header, body);
  root.append(modal);
  modal.addEventListener('close', () => modal.remove(), { once: true });
  modal.showModal();
  const num = v => String(v).padStart(2, '0');
  function still(row, label) {
    const span = el('span', 'us-still');
    span.append(image(row.frame), el('span', 'us-no', label), el('strong', '', row.time.split(' · ').at(-1)));
    return span;
  }
  function date(t) { const d = new Date(t); return num(d.getMonth() + 1) + '/' + num(d.getDate()) + ' ' + num(d.getHours()) + ':' + num(d.getMinutes()); }
  async function refresh(msg = '') {
    rows = await shelf.list();
    render();
    say(msg || shelf.warning(), !msg && !!shelf.warning());
  }
  function render() {
    detail = false;
    requested = null;
    body.replaceChildren();
    body.scrollTop = 0;
    say('');
    const tabs = el('div', 'us-tabs');
    for (const [key, label, eng] of [['save', '存档', 'SAVE'], ['load', '读档', 'LOAD'], ['fork', '分支', 'BRANCH']]) {
      const bt = button(label, () => { tab = key; page = 0; render(); });
      bt.append(el('small', '', eng));
      bt.dataset.tab = key;
      bt.setAttribute('aria-pressed', String(tab === key));
      tabs.append(bt);
    }
    body.append(tabs);
    let items = [];
    if (tab === 'fork') {
      const bt = button('＋  从当前进度开分支', () => prompt('fork', null, 0), 'us-primary us-new');
      body.append(bt);
      items = rows.filter(x => x.kind === 'line');
    }
    else {
      for (const row of rows.filter(x => x.kind === 'save'))
        items[row.slot - 1] = row;
      if (tab === 'load')
        items.push(...rows.filter(x => x.kind === 'backup'));
    }
    const total = Math.max(1, Math.ceil(items.length / 6) + (tab === 'save' && items.length % 6 === 0 && items.length > 0 ? 1 : 0), tab === 'save' ? page + 1 : 1);
    page = Math.max(0, Math.min(page, total - 1));
    const grid = el('div', 'us-grid');
    for (let i = page * 6; i < page * 6 + 6; i++) {
      const r = items[i], slot = i + 1;
      const label = r?.kind === 'backup' ? 'AUTO' : tab === 'fork' ? 'BR. ' + num(slot) : 'NO. ' + num(slot);
      const bt = button('', () => prompt(tab === 'fork' ? r ? 'resume' : 'fork' : tab, r, slot), 'us-slot' + (r ? '' : ' us-empty'));
      bt.dataset.slot = slot;
      if (r) {
        const txt = el('span', 'us-by');
        txt.append(el('b', '', r.name), el('span', '', r.excerpt || r.time), el('small', '', r.time.split(' · ').slice(0, 2).join(' ') + '  /  ' + date(r.at)));
        bt.append(still(r, label), txt);
        if (r.id === highlight)
          bt.setAttribute('data-selected', '');
        bt.setAttribute('aria-label', label + ' ' + r.name + ' ' + r.time);
      }
      else {
        bt.append(el('span', 'us-no', label), el('b', '', tab === 'load' ? '—' : '＋'), el('span', '', tab === 'fork' ? '新建分支' : '空白存档'), el('small', '', 'NO DATA'));
        bt.disabled = tab === 'load';
      }
      grid.append(bt);
    }
    const pages = el('div', 'us-pages'), prev = button('‹  上一页', () => { page--; render(); }), next = button('下一页  ›', () => { page++; render(); });
    prev.disabled = !page;
    next.disabled = page + 1 >= total && tab !== 'save';
    pages.append(prev, el('span', '', num(page + 1) + '  /  ' + num(total)), next);
    body.append(grid, pages, status);
  }
  function prompt(mode, row, slot) {
    detail = true;
    body.replaceChildren();
    body.scrollTop = 0;
    say('');
    const box = el('div', 'us-prompt'), buttons = el('div', 'us-actions');
    const name = el('input'), show = mode === 'save' ? here : row || here;
    const labels = { save: row ? '覆盖存档 ' + num(slot) : '保存至 ' + num(slot), load: '读取存档', resume: '继续分支', fork: '新建分支', remove: '删除存档' };
    const dest = mode === 'save' ? row?.name || here.time.split(' · ').at(-1) + ' · ' + here.time.split(' · ')[1] : '分支 ' + num(rows.filter(x => x.kind === 'line').length + 1);
    const desc = { save: row ? '原存档「' + row.name + '」将被替换。' : '保存当前进度和本轮重写记录。', load: '读取前会自动备份当前进度。', resume: '当前分支会自动保存，可随时切回。', fork: '从这里继续，原分支保留。', remove: '将永久删除「' + row?.name + '」。' };
    box.append(el('h3', '', labels[mode]), still(show, show.frame.who), el('strong', '', show.time), el('p', '', show.excerpt), el('p', '', desc[mode]));
    if (mode === 'save' || mode === 'fork') {
      name.value = dest;
      name.maxLength = 32;
      name.setAttribute('aria-label', mode === 'save' ? '存档名' : '分支名');
      name.autocomplete = 'off';
      name.onfocus = () => name.select();
      box.append(name);
    }
    if (row && ['save', 'load'].includes(mode)) {
      buttons.append(button('删除', () => prompt('remove', row, slot), 'us-danger'));
      buttons.append(button('开分支', () => prompt('fork', row, slot)));
    }
    buttons.append(button('返回', render), button(({ save: row ? '确认覆盖' : '保存', load: '读取', resume: '切换', fork: '进入分支', remove: '确认删除' })[mode], () => act(async () => {
      say('正在保存进度…');
      if (mode === 'save') {
        highlight = await shelf.save(name.value.trim() || dest, slot);
        await refresh('已保存至 ' + num(slot));
        return;
      }
      if (mode === 'remove') {
        await shelf.remove(row.id);
        await refresh('已删除');
        return;
      }
      const target = row ? (row.kind === 'turn' ? row : await shelf.get(row.id)) : null;
      await shelf.switchTo(target, mode, name.value.trim() || dest);
      restart();
    }), 'us-primary'));
    box.append(buttons, status);
    body.append(box);
  }
  body.append(status);
  say('正在读取…');
  act(async () => {
    rows = await shelf.list();
    if (requested) {
      const id = requested;
      const data = await shelf.turn(id);
      if (data)
        prompt('fork', data, 0);
      else if (id === world.story.at(-1)?.id) {
        prompt('fork', null, 0);
        say('该轮没有独立记录，将使用现在的进度。');
      }
      else {
        render();
        say('这条旧剧情没有保存当时的世界状态。可以从当前进度或已有存档开分支。', true);
      }
    }
    else {
      render();
      say(shelf.warning(), !!shelf.warning());
    }
  });
}
