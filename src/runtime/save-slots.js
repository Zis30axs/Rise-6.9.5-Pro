import { locations, parseState } from './model';
import { STORY_STEP_KEY, STORY_NOTEBOOK_QUEUE_KEY, storyCheckpoint } from './story-reroll';
import { activeProtagonist, gameMinute, otherProtagonists, personState, protagonistSlots, protagonistName } from './protagonist-world';
import { editStoryEntry } from './story-editor';
import { openNotebookDb, idbReq, txComplete } from './notebook';
import { openMemoryDb, rows as memoryRows } from './long-term-memory/storage';
import { loadMemorySettings } from './long-term-memory/settings';
import { memoryKey } from './long-term-memory/types';
import { MEMORY_OUTBOX_KEY } from './long-term-memory/outbox';
import { getCampusInterior } from './campus-interiors';
import { travelLocalClock } from './california';
import { errorMessage } from '../frontend/error-message';
const bookStore = 'scrapbooks', pageStore = 'pages';
function readTable(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v))
    throw Error('无法读取这个聊天的存档。');
  return v;
}
function views(state) {
  if (!state.protagonists)
    return [state];
  const p = state.protagonists;
  return [state, ...otherProtagonists(activeProtagonist(state), state).map(id => ({
      ...state, ...personState(state, id), protagonists: { ...p, accounts: { ...p.accounts, active: id },
        ...protagonistSlots(otherProtagonists(id, state), i => personState(state, i)) }
    }))];
}
// Unread City, standard Lite 3.6. A story result and the live world have separate lifetimes.
function ucFrame(world) {
  const { locationId, clock, scene } = world, who = activeProtagonist(world);
  return { locationId, hour: travelLocalClock(locationId, clock).hour, scene: scene ? { x: scene.x, z: scene.z } : null, who: protagonistName(world, who) };
}
const ucKey = 'unread_city_line_r3', ucSame = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const ucId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
const ucClock = c => ((c.day - 1) * 24 + c.hour) * 60 + c.minute;
function ucPair(s, id) {
  if (!s)
    return null;
  for (const hero of views(s)) {
    const list = hero.story, i = list.findIndex(x => x.id === id && x.role === 'assistant');
    if (i >= 0)
      return { hero, list, i, row: list[i], user: list[i - 1]?.role === 'user' ? list[i - 1] : null };
  }
  return null;
}
function ucCheckpoint(x, live) {
  if (!x)
    return null;
  try {
    const ref = x.settled ? parseState(x.settled) : live, valid = storyCheckpoint(x, ref);
    if (!valid || !ucPair(live, x.assistantId))
      return null;
    return x.settled ? { ...valid, settled: ref } : valid;
  }
  catch {
    return null;
  }
}
function ucFreeze(x, from, to) {
  if (!x || !ucPair(to, x.assistantId))
    return null;
  if (x.settled || ucSame(from, to))
    return x;
  return { ...x, settled: from };
}
// Three-way reconciliation. Unrelated changes and subsequent choices belong to the live world.
function ucReconcile(old, fresh, live, path = '') {
  if (ucSame(old, fresh))
    return live;
  if (ucSame(live, old))
    return fresh;
  if (path.endsWith('/autonomousSms') && live?.pending == null && old?.pending)
    return live;
  if (path.endsWith('/clock') && old && fresh && live) {
    const v = Math.max(0, ucClock(live) + ucClock(fresh) - ucClock(old));
    return { day: Math.floor(v / 1440) + 1, hour: Math.floor(v / 60) % 24, minute: v % 60 };
  }
  if ([old, fresh, live].every(Number.isFinite) && /\/cards\/(gpt|claude|gemini)$/.test(path)) {
    const next = live + fresh - old;
    if (!Number.isSafeInteger(next) || next < 0)
      throw Error('新结算的余额不足以保留后续交易。');
    return next;
  }
  if ([old, fresh, live].every(Number.isFinite) && /\/(energy|balance|health|stress|satiety|foodEnergy|morale|affinity|experience|quantity|amount|money|coins|xp|points|count|uses|score|stock|cursor|progress)$/.test(path)) {
    const v = Math.round((live + fresh - old) * 1e6) / 1e6;
    if (/\/(energy|health|stress|satiety|morale|affinity)$/.test(path))
      return Math.min(100, Math.max(0, v));
    return v >= 0 ? v : live;
  }
  if ([old, fresh, live].every(Array.isArray)) {
    for (const key of ['id', 'itemId', 'npcId', 'personId', 'key', 'owner', 'name', null]) {
      const id = x => key === null ? x : x?.[key];
      if (![old, fresh, live].every(rows => rows.every(x => ['string', 'number'].includes(typeof id(x))) && new Set(rows.map(id)).size === rows.length))
        continue;
      const maps = [old, fresh, live].map(rows => new Map(rows.map(row => [id(row), row])));
      const [a, b, c] = maps, result = [];
      // Insert replacements ahead of changes that were made after this turn.
      let last = -1;
      for (let i = 0; i < live.length; i++)
        if (a.has(id(live[i])))
          last = i;
      const append = () => { for (const row of fresh)
        if (!a.has(id(row)) && !c.has(id(row)))
          result.push(row); };
      if (last === -1)
        append();
      for (let i = 0; i < live.length; i++) {
        const row = live[i], k = id(row);
        if (!a.has(k))
          result.push(row);
        else if (b.has(k))
          result.push(ucReconcile(a.get(k), b.get(k), row, path + '/*'));
        else if (!ucSame(row, a.get(k)) && !/\/(story|journal|phone|messages|operations)$/.test(path))
          result.push(row);
        if (i === last)
          append();
      }
      return result;
    }
    if (old.length === live.length && fresh.length === old.length)
      return live.map((x, i) => ucReconcile(old[i], fresh[i], x, path + '/*'));
    return live;
  }
  if ([old, fresh, live].every(x => x && typeof x === 'object' && !Array.isArray(x))) {
    const result = { ...live };
    for (const key of new Set([...Object.keys(old), ...Object.keys(fresh)])) {
      if (['__proto__', 'constructor', 'prototype'].includes(key))
        continue;
      const x = ucReconcile(old[key], fresh[key], live[key], path + '/' + key);
      if (x === undefined)
        delete result[key];
      else
        result[key] = x;
    }
    return result;
  }
  return live;
}
function ucReplay(previous, rolled, live, cp, newId) {
  const current = ucPair(live, cp.assistantId), base = ucPair(previous, cp.assistantId);
  if (!current || !base)
    throw Error('找不到这条剧情，已保留现有进度。');
  const owner = activeProtagonist(previous), active = activeProtagonist(live);
  const orient = s => owner === active ? s : views(s).find(h => activeProtagonist(h) === active);
  const before = orient(previous), after = orient(rolled);
  if (!before || !after)
    throw Error('主角状态发生变化，请从该轮开分支。');
  const next = structuredClone(ucReconcile(before, after, live));
  // Later entries move with their elapsed time, while the original turn's new entries keep their own dates.
  // A delivered message is external history. Keep its ID and timestamp, never silently
  // delete it or roll the clock back behind it just to apply a shorter replacement.
  const lastDelivery = Math.max(-1, ...(live.autonomousSms?.history || []).map(x => x.at));
  if (lastDelivery > gameMinute(next)) {
    next.clock = structuredClone(live.clock);
    next.weather = structuredClone(live.weather);
    if (live.protagonists) {
      for (const k of ['backgroundLife', 'strategy'])
        if (live.protagonists[k])
          next.protagonists[k] = structuredClone(live.protagonists[k]);
    }
  }
  const offset = gameMinute(next) - gameMinute(live), cutoff = gameMinute(previous);
  if (offset && next.protagonists) {
    const stamp = gameMinute(next), memory = next.protagonists.weeklyMemory;
    const later = new Set(live.protagonists.weeklyMemory?.entries?.map(r => r.id));
    for (const r of memory?.entries || [])
      if (r.at > cutoff && later.has(r.id))
        r.at = Math.min(stamp, r.at + offset);
    const life = next.protagonists.backgroundLife;
    if (life)
      life.cursor = stamp;
    for (const person of Object.values(life?.people || {})) {
      person.nextDecisionAt = Math.max(stamp, person.nextDecisionAt);
      for (const ev of person.events)
        if (ev.at > stamp)
          ev.at = stamp;
    }
  }
  const reply = rolled.story.find(t => t.id === newId);
  if (!reply)
    throw Error('新回复缺少正文。');
  const selected = { ...reply };
  if (current.row.summary !== base.row.summary) {
    if (current.row.summary)
      selected.summary = current.row.summary;
    else
      delete selected.summary;
  }
  const timeline = owner === active ? next : personState(next, owner);
  timeline.story = current.list.map(x => x.id === cp.assistantId ? selected : x);
  return parseState(next);
}
// Missing historical state must never be guessed. Recover text only on pre-R3 messages.
function ucLegacyContext(state, id) {
  const pair = ucPair(state, id);
  if (!pair)
    throw Error('未找到这条剧情。');
  const start = pair.i - (pair.user ? 1 : 0), prompt = pair.user?.text || '请重新写这一段开场旁白，保留既定设定和视角。';
  const context = structuredClone(pair.hero);
  context.story = context.story.slice(0, start);
  if (!context.story.length)
    context.story = [{ id: 'intro-context', role: 'assistant', text: '故事即将开始。' }];
  return { input: prompt, before: parseState(context) };
}
function ucTextReply(state, id, reply) {
  const pair = ucPair(state, id);
  const result = editStoryEntry(state, id, pair.row.text, reply.text);
  return parseState(result);
}
// Private, per-chat IndexedDB. Keep only the active line in Tavern's chat variables.
const ucMain = () => ({ id: 'main', name: '主线', scope: '' });
function ucLine(v) {
  const x = v?.[ucKey];
  return x && typeof x.name === 'string' && /^[a-z0-9-]{1,80}$/i.test(x.id) && /^[a-z0-9-]{1,80}$/i.test(x.scope) ? x : ucMain();
}
function ucScope(root, line) { return line.scope ? JSON.stringify([root, 'uc-line', line.scope]) : root; }
function ucShelfDB() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB)
      return reject(Error('当前环境无法使用本机存档。'));
    const r = indexedDB.open('unread-city-saves-r3', 1);
    r.onupgradeneeded = () => {
      for (const k of ['index', 'snapshots', 'turns']) {
        const store = r.result.createObjectStore(k, { keyPath: 'key' });
        store.createIndex('root', 'root');
      }
    };
    r.onblocked = () => reject(Error('本机存档被占用，请关闭重复窗口。'));
    r.onerror = () => reject(r.error);
    r.onsuccess = () => resolve(r.result);
  });
}
const ucRowKey = (root, id) => JSON.stringify([root, id]);
async function ucRead(root, id, turn = false) {
  const db = await ucShelfDB();
  try {
    const t = db.transaction(id ? turn ? 'turns' : 'snapshots' : 'index', 'readonly');
    const result = id ? await idbReq(t.objectStore(turn ? 'turns' : 'snapshots').get(ucRowKey(root, id))) : await idbReq(t.objectStore('index').index('root').getAll(root));
    if (id && (!result || result.root !== root))
      return null;
    return result;
  }
  finally {
    db.close();
  }
}
async function ucWrite(root, rows, drop) {
  const db = await ucShelfDB();
  try {
    const t = db.transaction(['index', 'snapshots', 'turns'], 'readwrite');
    const done = txComplete(t, '未能保存到本机。');
    try {
      if (drop) {
        for (const table of ['index', 'snapshots'])
          t.objectStore(table).delete(ucRowKey(root, drop));
      }
      for (const item of rows) {
        if (item.root !== root)
          throw Error('档案所属聊天已改变。');
        const { data, ...meta } = item;
        if (item.kind === 'turn')
          t.objectStore('turns').put(item);
        else {
          t.objectStore('index').put(meta);
          t.objectStore('snapshots').put(item);
        }
      }
    }
    catch (error) {
      done.catch(() => { });
      t.abort?.();
      throw error;
    }
    await done;
  }
  finally {
    db.close();
  }
}
const ucMemoryTables = ['sources', 'events', 'entities', 'entity_links', 'vectors', 'metadata'];
async function ucExtras(scope) {
  const db = await openNotebookDb();
  try {
    const tx = db.transaction([pageStore, bookStore], 'readonly');
    const [pages, books] = await Promise.all([pageStore, bookStore].map(name => idbReq(tx.objectStore(name).index('scope').getAll(scope))));
    const memory = {};
    if (loadMemorySettings().enabled) {
      await Promise.all(ucMemoryTables.map(async (key) => { memory[key] = await memoryRows(key, scope); }));
    }
    return { pages, books, memory };
  }
  finally {
    db.close();
  }
}
function ucRescope(row, scope, book = false) {
  const id = book ? row.personId : row.id;
  return { ...row, scope, key: scope + '::' + id };
}
async function ucRestoreExtras(aux, scope) {
  if (!aux)
    return;
  if (aux.pages.length || aux.books.length) {
    const db = await openNotebookDb();
    try {
      const tx = db.transaction([pageStore, bookStore], 'readwrite'), done = txComplete(tx, '无法复制手账。');
      for (const page of aux.pages)
        tx.objectStore(pageStore).put(ucRescope(page, scope));
      for (const book of aux.books)
        tx.objectStore(bookStore).put(ucRescope(book, scope, true));
      await done;
    }
    finally {
      db.close();
    }
  }
  const keys = ucMemoryTables.filter(k => aux.memory?.[k]?.length);
  if (keys.length) {
    const db = await openMemoryDb(), tx = db.transaction(keys, 'readwrite'), done = txComplete(tx, '复制记忆失败');
    for (const name of keys)
      for (const row of aux.memory[name]) {
        const key = JSON.parse(row.key);
        key[0] = scope;
        tx.objectStore(name).put({ ...row, scope, key: JSON.stringify(key) });
      }
    await done;
  }
}
function ucData(vars) {
  const v = {};
  for (const k of ['unread_city', 'unread_city_before_week_skip', STORY_STEP_KEY, STORY_NOTEBOOK_QUEUE_KEY, MEMORY_OUTBOX_KEY])
    if (vars[k] != null) {
      try {
        v[k] = structuredClone(vars[k]);
      }
      catch {
        v[k] = JSON.parse(JSON.stringify(vars[k]));
      }
    }
  return v;
}
function ucLabel(state) {
  const t = state.clock;
  return '第 ' + t.day + ' 天 · ' + [t.hour, t.minute].map(x => String(x).padStart(2, '0')).join(':') + ' · ' + (getCampusInterior(state.locationId)?.label ?? locations.find(x => x.id === state.locationId)?.name ?? state.locationId);
}
function ucPack(root, line, vars, aux, kind, name, id = ucId()) {
  const world = vars.unread_city, tail = world.story.at(-1);
  return { key: ucRowKey(root, id), root, id, kind, line, name, at: Date.now(), frame: ucFrame(world), time: ucLabel(world), excerpt: (tail?.text || '').replace(/\s+/g, ' ').slice(0, 64), data: { vars, aux } };
}
function ucShelf(root, scope, line, host, check, getState, waitBooks, commit) {
  const read = () => { check(); const v = readTable(host.getVariables({ type: 'chat' })); if (ucLine(v).scope !== line.scope)
    throw Error('分支已切换，请重新打开角色卡。'); return v; };
  const verify = vars => { const latest = read(); if (!ucSame(vars.unread_city, latest.unread_city) || !ucSame(vars[STORY_STEP_KEY], latest[STORY_STEP_KEY]))
    throw Error('存档已更新，原进度保留，请再试一次。'); return latest; };
  let writes = Promise.resolve(), warning = '';
  async function capture() {
    await waitBooks();
    const vars = read(), world = getState();
    if (vars.unread_city && !ucSame(parseState(vars.unread_city), world))
      throw Error('当前画面与存档不同步，请重新进入。');
    const aux = await ucExtras(scope);
    const data = ucData(verify(vars));
    data.unread_city = world;
    return { aux, vars: data, token: vars };
  }
  function remember(vars, cp) {
    if (!cp)
      return;
    let copy;
    try {
      copy = ucData(vars);
    }
    catch {
      warning = '本轮无法建立本机快照，当前聊天已保存。';
      return;
    }
    const aux = ucExtras(scope).then(data => ({ data }), error => ({ error }));
    writes = writes.then(async () => {
      const { data, error } = await aux;
      if (error)
        throw error;
      await ucWrite(root, [ucPack(root, line, copy, data, 'turn', '剧情节点', cp.assistantId)]);
    }).catch(err => { warning = '本轮自动存档失败，当前聊天已保存。' + errorMessage(err); });
  }
  async function turn(id) {
    await writes;
    return ucRead(root, id, true);
  }
  async function switchTo(target, mode, name, expected) {
    const here = await capture();
    if (expected && !ucSame(expected, here.vars.unread_city))
      throw Error('生成期间进度发生变化，分支未切换。');
    const item = target || ucPack(root, line, here.vars, here.aux, 'line', line.name);
    if (item.root !== root)
      throw Error('请选择这个聊天的存档。');
    const data = structuredClone(item.data), values = data.vars;
    values.unread_city = parseState(values.unread_city);
    if (values[STORY_STEP_KEY] && !ucCheckpoint(values[STORY_STEP_KEY], values.unread_city))
      throw Error('该存档的剧情数据不完整。');
    if (values.unread_city_before_week_skip)
      parseState(values.unread_city_before_week_skip);
    const next = mode === 'fork' ? { id: ucId(), name: name || '新分支', parent: item.line.name } : mode === 'resume' ? { ...item.line } : { ...line };
    next.scope = ucId();
    const other = ucScope(root, next);
    if (values[MEMORY_OUTBOX_KEY]?.sources)
      values[MEMORY_OUTBOX_KEY].sources = values[MEMORY_OUTBOX_KEY].sources.map(s => ({ ...s, scope: other, key: memoryKey(other, s.id) }));
    const backup = ucPack(root, line, here.vars, here.aux, 'line', line.name, 'line:' + line.id);
    const outgoing = mode === 'load' ? [{ ...backup, id: ucId(), kind: 'backup', name: '读档前 · ' + line.name }] : [backup];
    outgoing[0].key = ucRowKey(root, outgoing[0].id);
    verify(here.token);
    if (mode === 'fork' && values[STORY_STEP_KEY] && item.kind === 'turn' && item.id !== values[STORY_STEP_KEY].assistantId) {
      outgoing.push(ucPack(root, next, values, data.aux, 'turn', '剧情节点', values[STORY_STEP_KEY].assistantId));
    }
    await ucWrite(root, outgoing);
    await ucRestoreExtras(data.aux, other);
    const latest = verify(here.token);
    const incoming = { ...latest, [ucKey]: next };
    for (const k of ['unread_city', 'unread_city_before_week_skip', STORY_STEP_KEY, STORY_NOTEBOOK_QUEUE_KEY, MEMORY_OUTBOX_KEY])
      delete incoming[k];
    Object.assign(incoming, values);
    commit(incoming);
  }
  return { line, root, remember, turn, switchTo, read,
    warning: () => warning,
    async list() { return (await ucRead(root)).filter(t => t.kind !== 'line' || t.line.id !== line.id).sort((a, b) => b.at - a.at); },
    async save(name, slot) { const snap = await capture(), id = 'slot:' + slot; await ucWrite(root, [{ ...ucPack(root, line, snap.vars, snap.aux, 'save', name || ucLabel(snap.vars.unread_city), id), slot }]); return id; },
    async remove(id) { read(); const row = await ucRead(root, id); if (!row || row.kind === 'line')
      throw Error('仅可删除手动存档和读档备份。'); await ucWrite(root, [], id); },
    async get(id) { const row = await ucRead(root, id); if (!row)
      throw Error('本机未找到这个存档。'); return row; },
    make: (vars, aux, id) => ucPack(root, line, vars, aux, 'turn', '剧情节点', id)
  };
}
export { ucKey, ucLine, ucScope, ucShelf, ucFreeze, ucPair, ucCheckpoint, ucLegacyContext, ucTextReply, ucReplay, ucSame, ucLabel, ucFrame };
