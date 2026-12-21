import { eventVenueLocation, eventBoard, phoneEventCalendar } from '../runtime/phone-events';
import type {CalendarEvent} from '../runtime/protagonist-world';
import { offerRows } from '../runtime/phone-offers';
import { financeView } from '../runtime/phone-finance';
import { historyFromChat, type ChatGptCommand } from '../runtime/chatgpt-client';
import { livehousePhoneView } from '../runtime/livehouse';
import { npcPeekPeople, npcPhoneView } from '../runtime/npc-phone';
import type { WorldAction, WorldState } from './types';
import { smsReadReceipt } from '../runtime/phone-sms';
import { savedPhonePerspectives, PHONE_SCENE_PREFIX } from '../runtime/phone-scene';
import { activeProtagonist, defaultPhoneAppearance, enableProtagonists, gameMinute, otherProtagonist, otherProtagonists, personState, phoneAccess, protagonistName, protagonistNames, type PhoneCommand } from '../runtime/protagonist-world';
import { locations } from '../runtime/model';
import { gameCalendar, gameDayFromISO, registrationNotice } from '../runtime/game-calendar';
import { resolveWeather, weatherNarrative } from '../runtime/weather';
import type { StoreItem } from '../runtime/convenience-store';
import { shopProductGameplay } from '../runtime/shop-product-effects';
import { deliveryListings, deliveryStoreStatus, ONLINE_SHOP_ID, SHOP_AISLES, shopListings } from '../runtime/phone-commerce';
import { protagonistHomeRooms } from '../runtime/natural-interactions';
import type { LedgerEntry, ProtagonistId } from '../runtime/dual-protagonists';
import { allNetworkAccounts, guestAccount, networkLegacyAliases, networkOwnerId, resolveNetworkAccount } from '../runtime/network-identities';
import { publicFacts } from '../runtime/network-feed';
import { canTradeStocks, stockAccount, STOCK_CALENDAR_LOCATION, stockName } from '../runtime/stock-world';
import { TOKYO_DELIVERY_FEE } from '../runtime/tokyo-world';

const product = ({ id, name, brand, price, category, purchaseUnit, packSize, useUnit, description }: StoreItem) =>
  ({ id, name, brand, price, category, purchaseUnit, packSize, useUnit, description: description ?? '' });

function buildShopProducts() {
  return shopListings().map(({ item, aisle }) => ({ ...product(item), aisle, gameplay: shopProductGameplay(item) }));
}
let shopProducts: ReturnType<typeof buildShopProducts> | undefined;

/** What the shopping and delivery apps list. Delivery menus follow each eatery's hours at this minute. */
function phoneStores(s: WorldState, owner: ProtagonistId) {
  const shop = shopProducts ??= buildShopProducts();
  const menu = deliveryListings();
  const delivery = [...new Set(menu.map(row => row.storeId))].map(storeId => ({ id: storeId, ...deliveryStoreStatus(storeId, s.clock),
    items: menu.filter(row => row.storeId === storeId).map(row => product(row.item)) }));
  const homeId = protagonistHomeRooms[owner];
  return {
    shop, shopId: ONLINE_SHOP_ID, aisles: SHOP_AISLES, delivery,
    home: { id: homeId, name: locations.find(row => row.id === homeId)?.name ?? '住处' },
    // Order history refers to items from either app.
    catalog: [...shop, ...delivery.flatMap(store => store.items)].map(({ id, name }) => ({ id, name })),
  };
}

function walletNote({ note, deltaCents }: LedgerEntry): string {
  const income = deltaCents > 0;
  if (note.startsWith('世界行动：')) {
    switch (note.slice('世界行动：'.length)) {
      case 'novel_travel':
      case 'ride_transit': return '交通费';
      case 'buy_item':
      case 'pack_item': return '购物付款';
      case 'pack_service': return '餐点打包';
      case 'law_case': return income ? '律师业务收入' : '律师业务支出';
      default: return income ? '日常收入' : '日常支出';
    }
  }
  if (note.startsWith('后台出行：')) {
    const appointment = /^后台出行：为日程「(.+)」前往目标地点$/u.exec(note);
    return appointment ? `交通费 · ${appointment[1]}` : '交通费';
  }
  if (note === '剧情行动' || note === '剧情结算') return income ? '日常收入' : '日常支出';
  if (note === '调试调整余额' || note === '调试调整时间') return '余额调整';
  return note;
}

type PhoneRequest<C extends PhoneCommand = PhoneCommand> = {
  binding: string; revision: number; requestId: string; owner: ProtagonistId; command: C;
};

/** Capability for the embedded phone only. Never exposes the other person's save wholesale. */
export function createWorldPhoneApi(options: {
  session: string; current(): boolean; busy(): boolean; state(): WorldState;
  commit(action: Extract<WorldAction, {type:'phone_app'|'wait'}>): WorldState;
  requestReply?(messageId: string): Promise<void>;
  openStory?(id: string, viewpoint: string): void;
}) {
  const view = (s: WorldState, owner = activeProtagonist(s), includeChatArchive = false) => {
    // Loaded saves already have normalized personal slots. Only synthesize a world for a legacy single-view save.
    const enabled = s.protagonists?.fourth && s.protagonists.third ? s : enableProtagonists(s), p = enabled.protagonists!, active = activeProtagonist(enabled);
    const person = personState(enabled, owner), d = p.devices[owner];
    const now = gameMinute(enabled);
    const dual = p.conversations ?? [];
    const chatArchive = Array.isArray(d.chatGpt) ? historyFromChat(d.chatGpt) : d.chatGpt;
    const social = npcPhoneView(enabled, owner);
    const phoneScenes = savedPhonePerspectives(enabled, owner, social);
    const readByRecipient = (id: string, recipient: ProtagonistId) =>
      personState(enabled, recipient).phone.some(row => row.id === id && row.read);
    // Detach only the public projection, never hand out a mutable reference to a committed save.
    return structuredClone({
      binding: JSON.stringify([options.session, active]), revision: p.revision,
      active, owner, name: protagonistName(enabled, owner), now: gameMinute(s), clock: s.clock,
      calendarDate: gameCalendar(s.clock.day), weather: weatherNarrative(resolveWeather(s)), reporting: registrationNotice(s.clock.day),
      deviceId: p.accounts.people[owner].deviceId, appearance: d.appearance ?? defaultPhoneAppearance(owner),
      locationId: person.locationId, theme: p.accounts.people[owner].theme,
      cards: p.accounts.people[owner].cards,
      offers: owner===active?offerRows(d.offers,now):[], finance: financeView(owner===active?p.finance:undefined,owner),
      ledger: p.accounts.ledger.filter(e => e.actor === owner).slice(-60).map(e => ({ ...e, note: walletNote(e) })),
      chatGpt: chatArchive?.threads.find(t => t.id === chatArchive.activeId)?.turns ?? [],
      chatGptArchive: includeChatArchive ? chatArchive : undefined,
      cityEvents: owner===active?eventBoard(p.phoneEvents,owner,now,eventVenueLocation(enabled)):[],
      calendar: [...d.calendar,...phoneEventCalendar(p.phoneEvents,owner,now).map(e=>({...e,reminded:now>=e.start} as CalendarEvent))], dailyPlans: person.schedule, notifications: d.notifications,
      locked: d.locked, share: d.share,
      music: livehousePhoneView(enabled, owner),
      npcPhone: { ...social, messages: social.messages.map(m => ({ ...m,
        receipt: m.direction === 'outgoing' ? smsReadReceipt(m.at, now, m.status === 'answered') : 'received',
      })) },
      // Only the active protagonist's lived context is visible to the NPC peek LLM.
      peekContext: owner === active ? {
        recentStory: person.story.filter(row => !row.id.startsWith(PHONE_SCENE_PREFIX)).slice(-8).map(row => ({role:row.role,text:row.text.slice(0,450)})),
        recentJournal: person.journal.slice(-12).map(row => ({text:row.text.slice(0,240)})),
      } : null,
      orders: p.orders.filter(o=>o.owner===owner), messages: person.phone, phoneScenes,
      conversation: dual.filter(m=>m.from===owner||m.to===owner).map(m=>({
        ...m, direction: m.from===owner?'outgoing':'incoming',
        answered: m.expectsReply && dual.some(reply=>reply.replyTo===m.id),
        receipt: m.from===owner ? smsReadReceipt(m.at, now,
          dual.some(reply=>reply.replyTo===m.id), readByRecipient(m.id,m.to)) : 'received',
      })),
      audit: p.accounts.phoneAccess.filter(e=>e.owner===owner).slice(-30),
      ...phoneStores(enabled, owner),
      deliveryFee: TOKYO_DELIVERY_FEE,
      destinations: locations.map(({id,name})=>({id,name})),
      other: {id:otherProtagonist(active),name:protagonistNames[otherProtagonist(active)],...phoneAccess(enabled,otherProtagonist(active))},
      others: otherProtagonists(active, enabled).map(id => ({id, name: protagonistName(enabled, id), ...phoneAccess(enabled, id)})),
    });
  };
  const listeners=new Set<() => void>();
  let stockShortcut: { owner: ProtagonistId; code: string } | undefined;
  // An open inspection can refresh without repeatedly writing audit/journal entries.
  // Its capability is local to this phone session; access is checked on every read.
  const inspections = new Set<string>();
  function requireStockPhone() {
    if (!options.current()) throw Error('剧情手机连接已结束');
  }
  function stockView(s: WorldState) {
    const owner = activeProtagonist(s);
    const snapshot = {
      binding: JSON.stringify([options.session, owner]), phoneRevision: s.protagonists?.revision ?? 0,
      owner, state: stockAccount(s,owner), canTrade: canTradeStocks(s,owner),
      favorites: s.protagonists?.devices[owner].stockWatchlist ?? [],
      cards: s.protagonists?.accounts.people[owner].cards ?? {gpt: Math.round(s.player.balance*100), claude: 0, gemini: 0},
    };
    return JSON.parse(JSON.stringify(snapshot)) as typeof snapshot;
  }
  function commitPhoneRequest(raw: PhoneRequest) {
    if(!options.current()||options.busy()) throw Error('请等待当前行动结束后再操作手机');
    const s=options.state();
    if(!raw||raw.binding!==JSON.stringify([options.session,activeProtagonist(s)])) throw Error('主角或聊天已经切换，请重新打开应用');
    if(raw.revision!==(s.protagonists?.revision??0)&&!s.protagonists?.operations.some(o=>o.id===raw.requestId)) throw Error('手机状态已更新，请刷新后重试');
    if (raw.owner !== activeProtagonist(s)) {
      // Idempotent replays can skip settlement, but must not reveal a newly locked device.
      const access = phoneAccess(s,raw.owner);
      if (raw.command.type === 'inspect' ? !access.read : !access.write) throw Error(access.reason);
      if (raw.command.type === 'inspect' && s.protagonists?.operations.some(o=>o.id===raw.requestId) && !inspections.has(JSON.stringify([raw.binding,raw.owner]))) throw Error('请重新拿起这台手机');
    }
    // Saving a bubble never sends an LLM request. The player can type multiple
    // consecutive messages before explicitly choosing to request a reply.
    const next=options.commit({type:'phone_app',requestId:raw.requestId,owner:raw.owner,command:raw.command});
    if (raw.command.type === 'inspect') inspections.add(JSON.stringify([raw.binding,raw.owner]));
    return next;
  }
  return Object.freeze({
    askChatGpt(raw: PhoneRequest<Extract<PhoneCommand, {type:'chatgpt_ask'}>>) {
      if (raw?.command?.type !== 'chatgpt_ask') throw Error('这条消息无法发送。');
      commitPhoneRequest(raw);
    },
    chatGptAction(raw: PhoneRequest<ChatGptCommand>) {
      if (!['chatgpt_ask','chatgpt_select','chatgpt_delete','chatgpt_clear'].includes(raw?.command?.type)) throw Error('这条消息无法发送。');
      commitPhoneRequest({...raw, command:{...raw.command, baseRevision:raw.revision}});
    },
    stock() {
      requireStockPhone();
      return stockView(options.state());
    },
    actStock(raw: PhoneRequest<Extract<PhoneCommand, {type:'stock_trade'|'stock_funds'|'stock_watch'}>>) {
      requireStockPhone();
      if (!raw || !['stock_trade','stock_funds','stock_watch'].includes(raw.command?.type)) throw Error('证券操作无效');
      return stockView(commitPhoneRequest(raw));
    },
    queueStockShortcut(code: string) {
      if (!options.current() || !stockName(code)) return;
      stockShortcut = { owner: activeProtagonist(options.state()), code };
    },
    clearStockShortcut() { stockShortcut = undefined; },
    endInspection() { inspections.clear(); },
    takeStockShortcut() {
      const pending=stockShortcut; stockShortcut=undefined;
      return pending && options.current() && pending.owner===activeProtagonist(options.state()) ? pending.code : null;
    },
    async scheduleStock(raw: {binding:string;requestId:string;code:string;date:string;time:string;duration:number}) {
      if (!options.current() || options.busy()) throw Error('请等待当前行动结束后再操作手机');
      const s=options.state(), owner=activeProtagonist(s), name=stockName(raw?.code);
      if (raw?.binding!==JSON.stringify([options.session,owner]) || !name) throw Error('主角或聊天已切换');
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time)) throw Error('请选择有效时间');
      const [hour,minute]=raw.time.split(':').map(Number);
      options.commit({type:'phone_app',requestId:raw.requestId,owner,command:{
        type:'calendar_save',id:raw.requestId,title:`回顾${name}行情`,locationId:STOCK_CALENDAR_LOCATION,
        stockCode:raw.code,start:(gameDayFromISO(raw.date)-1)*1440+hour*60+minute,duration:raw.duration,
      }});
      return this.stock();
    },
    networkIdentity(label: string) {
      if (!options.current()) throw Error('剧情手机连接已结束');
      const saved = allNetworkAccounts(options.state().protagonists?.internet);
      const known = resolveNetworkAccount(label) || saved.find(a => a.id === label || a.nickname === label || '@' + a.username === label);
      if (known) return {...known};
      // Historical 'me' had no ownership field. Never attribute it to the current viewpoint.
      if (label === 'me') return {...guestAccount('旧账号'), id:'legacy:me', username:'archived', email:'archived@post.sov'};
      try { return guestAccount(label); } catch { return null; }
    },
    /** Public-network capability: deliberately excludes private story, SMS, schedules and identities' real names from prompts. */
    network() {
      if (!options.current()) throw Error('剧情手机连接已结束');
      const s = options.state(), active = activeProtagonist(s);
      return {
        binding: JSON.stringify([options.session, active]), ownerId: networkOwnerId(active),
        space: 'unread-city:network:' + options.session,
        accounts: allNetworkAccounts(s.protagonists?.internet).map(a => ({...a})),
        legacyAliases: networkLegacyAliases(),
        follows: (s.protagonists?.internet?.follows ?? []).map(pair => [...pair]),
        publicFacts: publicFacts(s),
      };
    },
    subscribe(callback: () => void) { listeners.add(callback); return () => { listeners.delete(callback); }; },
    notify() { for(const listener of [...listeners]) { try { listener(); } catch { /* A detached phone view cannot stop world state saves. */ } } },
    read() { if(!options.current()) throw Error('剧情手机连接已结束');return view(options.state()); },
    peek() {
      if (!options.current()) throw Error('剧情手机连接已结束');
      const state=options.state(), owner=activeProtagonist(state), people=npcPeekPeople(state);
      const ids=new Set(people.map(p=>p.id));
      return structuredClone({people, pages:(state.protagonists?.npcPhone?.peeks??[]).filter(p=>p.owner===owner && ids.has(p.npcId))});
    },
    readInspected(raw: {binding:string;owner:ProtagonistId;includeChatArchive?:boolean}) {
      if (!options.current()) throw Error('剧情手机连接已结束');
      const s = options.state();
      if (!raw || raw.binding !== JSON.stringify([options.session, activeProtagonist(s)]) ||
          !inspections.has(JSON.stringify([raw.binding,raw.owner]))) throw Error('请重新拿起这台手机');
      const access = phoneAccess(s,raw.owner);
      if (!access.read) throw Error(access.reason);
      return view(s,raw.owner,raw.includeChatArchive === true);
    },
    async act(raw: PhoneRequest) {
      return view(commitPhoneRequest(raw),raw.owner);
    },
    /** Advance actual game time; the saved clock controls delivery/read projection. */
    async waitForRead(raw: {binding:string;revision:number;now:number;minutes:number}) {
      if (!options.current() || options.busy()) throw Error('请等待当前行动结束后再推进游戏时间');
      const state = options.state();
      if (!raw || raw.binding !== JSON.stringify([options.session,activeProtagonist(state)]))
        throw Error('主角或聊天已经切换，请重新打开应用');
      if (raw.revision !== (state.protagonists?.revision ?? 0) || raw.now !== gameMinute(state))
        throw Error('游戏时间或手机状态已更新，请刷新后重试');
      if (!Number.isInteger(raw.minutes) || raw.minutes < 1 || raw.minutes > 120)
        throw Error('等待时间必须在 1–120 分钟内');
      const next=options.commit({type:'wait',minutes:raw.minutes});
      return view(next);
    },
    returnToStory(raw: {binding: string; storyId: string}) {
      if (!options.current() || options.busy()) throw Error('请等待当前操作完成后再返回正文');
      const state = options.state(), owner = activeProtagonist(state);
      if (!raw || raw.binding !== JSON.stringify([options.session, owner])) throw Error('主角或聊天已经切换，请重新打开应用');
      const scene = savedPhonePerspectives(state, owner).find(link => link.storyId === raw.storyId);
      if (!scene) throw Error('这段视角记录已不可查看');
      if (!options.openStory) throw Error('当前界面无法打开视角记录');
      options.openStory(scene.storyId, scene.viewpoint);
    },
    async retryReply(messageId: string) {
      if(!options.current()||options.busy()) throw Error('请等待当前行动结束后重试回复');
      if(!options.requestReply) throw Error('自动短信回复暂不可用');
      await options.requestReply(messageId);
      return view(options.state());
    },
  });
}



