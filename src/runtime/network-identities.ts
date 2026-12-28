import { RETIRED_CAMPUS_ID } from './legacy-campus';
import originals from '../worldbook/campus-originals.json';
import majo from '../worldbook/majo-residents.json';
import watanare from '../worldbook/watanare-residents.json';
import bang from '../worldbook/bang-dream-canon.json';
import background from '../worldbook/background-characters.json';
import music from '../worldbook/poppin-party.json';
import { enabledBandEntries } from './band-members';
import edogawa from '../worldbook/edogawa-music.json';
import circle from '../worldbook/circle-livehouse.json';
import clinic from '../worldbook/fengjin-clinic.json';
import type { ProtagonistId } from './dual-protagonists';
import { parseNetworkFeed, type NetworkPost } from './network-posts';

export interface NetworkAccount {
  id: string;
  personId: string | null;
  kind: 'person' | 'institution' | 'chatter' | 'band' | 'guest';
  nickname: string;
  username: string;
  email: string;
  bio: string;
  avatarId: string;
  dormant: boolean;
}
/** Only the game's authored campaign issuers carry the platform's issuer badge. */
export const campaignIssuers = Object.freeze({
  market: 'institution:star-market',
  supper: 'institution:after-school-bento',
} as const);
export type CampaignId = keyof typeof campaignIssuers;
export const DEEPMIND_ACCOUNT_ID = 'institution:google-deepmind' as const;
export function isVerifiedIssuer(accountId: string): boolean {
  return accountId === campaignIssuers.market || accountId === campaignIssuers.supper;
}
/** Verified badge display covers official campaign merchants, official MyGO!!!!!, and Google DeepMind. */
export function isVerifiedAccount(accountId: string): boolean {
  return isVerifiedIssuer(accountId) || accountId === 'band:mygo' || accountId === DEEPMIND_ACCOUNT_ID;
}
/** Accounts whose root posts are strictly pre-authored by timeline schedule; LLM may only write replies for them. */
export function isReplyOnlyNetworkAccount(accountId: string): boolean {
  return accountId === DEEPMIND_ACCOUNT_ID;
}
export interface InternetState { follows: [string, string][]; guests: {nickname: string}[]; customName?: string; posts?: NetworkPost[] }

// These are authored game identities, not claims about real accounts or addresses.
const authored: Record<string, [string, string, string]> = {
  soyo: ['aroma', 'soyo', '茶与香气，偶尔记下一点日常。'],
  sakiko: ['夜曲', 'sakiko', '把没有说完的话留给音乐。'],
  'poppin-kasumi': ['星星的回音', 'kasumi', '今天又找到一段闪闪发光的旋律！'],
  'poppin-rimi': ['低音与巧克力螺', 'rimi', '把今天哼到的曲子记在这里。'],
  'poppin-saya': ['烤箱旁的鼓点', 'saya', '面包出炉前，还来得及练一遍。'],
  'poppin-arisa': ['盆栽值日生', 'ichigaya_arisa', '养盆栽，偶尔弹琴。'],
  'toyama-asuka': ['跑完这一圈', 'toyama_asuka', '跑步和读书的日常。'],
  'sumimi-mana': ['真奈的甜甜圈', 'sumimi_mana', '和初华一起唱歌。今天也辛苦啦！'],
  'poppin-tae': ['花园电气吉他', 'otae', '今天也想听听不同的声音。'],
  'bang-tomori': ['流星收集箱', 'tomori', '收集石头，也收集一闪而过的句子。'],
  'bang-anon': ['AnON', 'anon', '今天也想试一点新东西。'],
  'bang-taki': ['一拍之后', 'taki', '鼓、练习，还有忙完后的片刻。'],
  'bang-rana': ['抹茶时间', 'rana', '抹茶。吉他。'],
  'bang-mutsumi': ['CucumberT_T', 'mutsumi', '今天也给植物浇了水。'],
  'bang-uika': ['海边的光', 'uika', '音乐与远处的海。'],
  'bang-umiri': ['低音航线', 'umiri', '让低音稳稳落地。'],
  'bang-nyamu': ['喵梦', 'nyamu', '分享妆容、镜头和日常。'],
  'majo-emma': ['樱色便签', 'emma', '慢慢把想说的话写下来。'],
  'majo-hiro': ['静夜书页', 'hiro', '读书，记事。'],
  'majo-sherry': ['柑橘笔记', 'sherry', '一本还在续写的读书笔记。'],
  'majo-koko': ['可可放送', 'koko', '今天也一起聊聊天。'],
  'watanare-renako': ['软糖暂停中', 'renako', '休息一下，再试着向前一步。'],
  'watanare-mai': ['白昼镜面', 'mai', '记录光与风景。'],
  'watanare-ajisai': ['绣球小径', 'ajisai', '把平凡的好天气留在这里。'],
  'watanare-satsuki': ['月下书签', 'satsuki', '随手读，随手记。'],
  'watanare-kaho': ['小小快门', 'kaho', '发现日常里的有趣瞬间。'],
  fengjin: ['风中的花信', 'fengjin', '愿每个人都能照顾好自己。'],
};
type Entry = { name: string; keys?: string[]; extensions?: { personId?: string; networkAccount?: boolean } };
const entries: Entry[] = [
  {name: '长崎素世', keys: ['素世'], extensions: {personId: 'soyo'}},
  {name: '丰川祥子', keys: ['祥子'], extensions: {personId: 'sakiko'}},
  ...majo.entries, ...watanare.entries, ...bang.entries, ...circle.entries, ...edogawa.entries, ...music.entries, ...originals.entries, ...clinic.entries, ...background.entries,
  ...enabledBandEntries,
];
const people = [...new Map(entries.flatMap(entry => {
  const {personId, networkAccount} = entry.extensions ?? {};
  return personId && networkAccount !== false ? [[personId, entry] as const] : [];
})).entries()];
const neutralNames = ['微风信笺', '路灯下', '晴窗一角', '晚风来信', '雨后散步', '薄荷书签', '街角手记', '留白日记'];
function code(id: string) {
  let n = 2166136261;
  for (const c of id) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0;
  return n;
}
function account(id: string, kind: NetworkAccount['kind'], nickname: string, username: string, bio: string, personId: string | null = null): NetworkAccount {
  return { id, kind, personId, nickname, username, bio, email: `${username}@post.sov`, avatarId: personId ?? id, dormant: id === 'band:crychic' };
}
export const networkAccounts: readonly NetworkAccount[] = Object.freeze([
  ...people.map(([id]) => {
    const [nickname, username, bio] = authored[id] ?? [neutralNames[code(id) % neutralNames.length]! + '_' + code(id).toString(16).slice(-4), id.replaceAll('-', '_'), '偶尔在这里留下几句话。'];
    return Object.freeze(account(`person:${id}`, 'person', nickname, username, bio, id));
  }),
  account(DEEPMIND_ACCOUNT_ID, 'institution', 'Google DeepMind', 'GoogleDeepMind', 'Solving intelligence to advance science and benefit humanity.'),
  account('institution:reuters', 'institution', 'Reuters 日本动态', 'reuters_jp', '未读之城内的日本动态。'),
  account('institution:nhk', 'institution', 'NHK', 'nhk', '未读之城内的公共新闻与生活资讯。'),
  account('institution:weather', 'institution', '气象厅', 'weather_jp', '天气消息与出行提醒。'),
  account('institution:tokyo', 'institution', '东京公共通知', 'tokyo_notice', '城市公告与公共生活资讯。'),
  account('institution:transit', 'institution', '东京交通', 'tokyo_transit', '公开交通消息与出行资讯。'),
  account(campaignIssuers.market, 'institution', '星空商店街', 'star_market', '购物券、生活用品和街区商店的消息。'),
  account(campaignIssuers.supper, 'institution', '放课后便当社', 'after_school_bento', '在放课后给晚归的人留一份热饭。'),
  account('chatter:midnight', 'chatter', '凌晨还没睡', 'midnight_notes', '深夜碎碎念，天亮就去睡。'),
  account('chatter:campus', 'chatter', '窗边观察员', 'campus_window', '校园公共生活的零碎见闻。'),
  account('chatter:kabuto', 'chatter', '兜町茶水间', 'kabuto_tea', '普通东证散户日常看盘随感，只聊市场行情不涉及剧中个人生活。'),
  account('chatter:finwatch', 'chatter', '东都财经观察', 'tokyo_finwatch', '汇整东京股票板块轮动、除息动向与汇市公开快讯。'),
  account('chatter:livehouse', 'chatter', '最后一排', 'livehouse_backrow', '记录公开演出和散场后的街灯。'),
  account('chatter:plants', 'chatter', '阳台有点绿', 'balcony_green', '植物、浇水和慢慢生长的日子。'),
  account('band:poppin-party', 'band', 'Poppin’Party', 'poppinparty', 'Poppin’Party 五人的演出和音乐消息。'),
  account('band:sumimi', 'band', 'sumimi', 'sumimi', '三角初华与纯田真奈的双人偶像组合。'),
  account('band:mygo', 'band', 'MyGO!!!!!', 'mygo', 'MyGO!!!!! 官方账号。'),
  account('band:avemujica', 'band', 'Ave Mujica', 'avemujica', 'Ave Mujica 官方账号。'),
  account('band:crychic', 'band', 'CRYCHIC', 'crychic', '留在那段时光里的声音。'),
].map(a => Object.freeze(a)));
const byId = new Map(networkAccounts.map(a => [a.id, a]));
const aliases = new Map<string, string>();
for (const a of networkAccounts) {
  aliases.set(a.id, a.id); aliases.set('@' + a.username, a.id);
  aliases.set(a.nickname, a.id);
  if (a.personId) aliases.set(a.personId, a.id);
}
for (const [id, e] of people) {
  aliases.set(e.name, `person:${id}`);
  // Reuse the authored person aliases for old forum/contact names. Clinic topic
  // triggers are not names and must remain available to unrelated guest accounts.
  for (const key of e.keys ?? []) {
    if (id === 'fengjin' && key === '谈心') continue;
    if (!aliases.has(key)) aliases.set(key, `person:${id}`);
  }
}
for (const entry of music.entries) {
  if (entry.extensions.personId) continue;
  const band = entry.name === 'sumimi' ? 'band:sumimi' : 'band:poppin-party';
  for (const name of entry.keys) if (/^[a-z’']+$/i.test(name)) aliases.set(name.toLowerCase(), band);
}
for (const name of ['CRYCHIC', 'crychic']) aliases.set(name, 'band:crychic');
export const accountById = (id: string) => byId.get(id) ?? null;
export const resolveNetworkAccount = (id: string) => typeof id === 'string' ? byId.get(aliases.get(id.trim()) ?? aliases.get(id.trim().toLowerCase()) ?? '') ?? null : null;
export const networkOwnerId = (owner: ProtagonistId) => `person:${owner === 'emma' ? 'majo-emma' : owner === 'renako' ? 'watanare-renako' : owner}`;
export const networkLegacyAliases = () => Object.fromEntries(aliases);
// Search locally by authored names as well as handles, without changing the public nickname or generation payload.
const personNames = new Map(people.map(([id,e]) => [id,e.name]));
export function matchesNetworkAccount(a:NetworkAccount,query:string) {
  const q=query.trim().toLowerCase();
  return !q || [a.nickname,'@'+a.username,a.personId && personNames.get(a.personId)].some(v=>v && v.toLowerCase().includes(q)) || resolveNetworkAccount(q)?.id===a.id;
}
export function guestAccount(value: string): NetworkAccount {
  if (typeof value !== 'string' || !value.trim() || value.length > 30 || /[\u0000-\u001f<>|｜]/.test(value)) throw Error('网友昵称无效');
  const nickname = value.trim().normalize('NFC');
  const suffix = code(nickname).toString(16).padStart(8, '0') + code('network:' + nickname).toString(16).padStart(8, '0');
  return account('guest:' + suffix, 'guest', nickname, 'guest_' + suffix, '偶尔在这里留下几句话。');
}
export function allNetworkAccounts(state?: InternetState): NetworkAccount[] {
  const custom = state?.customName ? [account('person:custom', 'person', state.customName, 'riverside_resident', '', 'custom')] : [];
  return [...networkAccounts, ...custom, ...(state?.guests ?? []).map(g => guestAccount(g.nickname))];
}
export function parseInternetState(raw: unknown): InternetState {
  if (raw === undefined) return {follows: [], guests: []};
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as InternetState).follows) || (raw as InternetState).follows.length > 10000)
    throw Error('网络关注记录无效');
  const candidates = (raw as InternetState).guests ?? [];
  if (!Array.isArray(candidates) || candidates.length > 1000) throw Error('网友账号记录无效');
  const guests = candidates.map(g => ({nickname: guestAccount(g?.nickname).nickname}));
  const customName = (raw as InternetState).customName;
  if (customName !== undefined && (typeof customName !== 'string' || !customName.trim() || customName.length > 64 || /[\u0000-\u001f<>|]/.test(customName)))
    throw Error('自定义用户昵称无效');
  const accounts = new Map(allNetworkAccounts({follows: [], guests, ...(customName ? { customName } : {})}).map(a => [a.id, a]));
  if (accounts.size !== networkAccounts.length + guests.length + (customName ? 1 : 0)) throw Error('网友账号重复');
  const seen = new Set<string>();
  const follows: [string, string][] = [];
  const former = 'person:' + RETIRED_CAMPUS_ID;
  for (const pair of (raw as InternetState).follows) {
    if (Array.isArray(pair) && pair.length === 2 && pair.includes(former) &&
        accounts.has(pair[0] === former ? pair[1] : pair[0])) continue;
    if (!Array.isArray(pair) || pair.length !== 2 || !accounts.has(pair[0]) || !accounts.has(pair[1]) || pair[0] === pair[1] || accounts.get(pair[0])!.dormant)
      throw Error('网络关注对象无效');
    if (!seen.has(pair.join('|'))) { follows.push([pair[0], pair[1]]); seen.add(pair.join('|')); }
  }
  const result: InternetState = { follows, guests, ...(customName ? { customName } : {}) };
  if (Object.hasOwn(raw, 'posts')) {
    // Validate old threads before removing this author. Keep other people's replies and likes.
    const authors = new Set([...accounts.values()].filter(a => !a.dormant).map(a => a.id));
    const posts = parseNetworkFeed((raw as InternetState).posts, authors.add(former));
    const removed = new Set(posts.filter(p => p.author === former).map(p => p.id));
    result.posts = posts.filter(p => !removed.has(p.id));
    for (const post of result.posts) {
      if (post.parent && removed.has(post.parent)) post.parent = null;
      if (post.likes.includes(former)) post.likes = post.likes.filter(id => id !== former);
    }
  }
  return result;
}
export function changeNetworkFollow(raw: InternetState | undefined, from: string, to: string, following: boolean): InternetState {
  const next = parseInternetState(raw);
  const accounts = new Map(allNetworkAccounts(next).map(a => [a.id, a]));
  if (!accounts.has(from) || !accounts.has(to) || from === to || accounts.get(from)!.dormant) throw Error('无法关注这个账号');
  next.follows = next.follows.filter(([a, b]) => a !== from || b !== to);
  if (following) next.follows.push([from, to]);
  return parseInternetState(next);
}
export function registerNetworkGuests(raw: InternetState | undefined, names: string[]): InternetState {
  const next = parseInternetState(raw);
  for (const nickname of names) {
    const candidate = guestAccount(nickname);
    if (resolveNetworkAccount(candidate.nickname)) continue;
    const existing = next.guests.find(g => guestAccount(g.nickname).id === candidate.id);
    if (existing && existing.nickname !== candidate.nickname) throw Error('网友账号标识冲突');
    if (!existing) next.guests.push({nickname: candidate.nickname});
  }
  return parseInternetState(next);
}
