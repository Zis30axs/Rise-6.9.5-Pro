import { majorAppIds } from './major-tools';

export const handsetApps = {
  worldmessages: '消息', notifications: '通知', mail: '邮箱', appie: 'Appie Pay', chatgpt: 'ChatGPT',
  worldcalendar: '日历', worldtaxi: '东都出行', cityevents:'同城活动', worldshop: '购物', worlddelivery: '外卖', forum: 'Xitter', music: '音乐',
  law: '法学', code: '计算机', econ: '经济', design: '设计', lit: '汉语言', math: '数学',
  psych: '心理', bio: '生物', peek: '查手机', worldstock: '东都证券', twiitch: 'Twiitch',
  settings: '设置', appstore: 'App Store', tiktok: 'TikTok', radio: '校园电台', snapbook: '拍立记',
} as const;

export type HandsetApp = keyof typeof handsetApps;
export const dockApps = ['worldmessages', 'worldcalendar', 'notifications', 'appie'] as const satisfies readonly HandsetApp[];
export const quickApps = ['forum', 'mail', 'worldshop', 'worlddelivery'] as const satisfies readonly HandsetApp[];
export const appLibrary = [
  { label: '校园', apps: [...majorAppIds, 'radio'] },
  { label: '生活', apps: ['worldtaxi','cityevents', 'worldstock'] },
  { label: '媒体', apps: ['twiitch', 'tiktok', 'snapbook'] },
  { label: '工具', apps: ['chatgpt', 'appstore', 'peek', 'settings'] },
] as const satisfies readonly { label: string; apps: readonly HandsetApp[] }[];

/** The index filters only the buttons already available on this device. */
const aliases: Partial<Record<HandsetApp, string>> = {
  cityevents:'演出 交换 市集 工作坊 预约 票夹 签到 票务', worldmessages: '信息 短信 群聊 联系人 聊天 sms', worldcalendar: '日程 约定 calendar',
  appie: '钱包 银行卡 支付 转账 余额', notifications: '提醒 通知中心',
  mail: '邮件 收件箱 回执', worldshop: '网购 商城 订单', worlddelivery: '点餐 订单', worldtaxi: '打车 出租车 叫车 交通 地铁 轻轨 公交 taxi',
  forum: '动态 论坛', worldstock: '行情 股票', settings: '外观 壁纸 隐私',
  appstore: '应用商店 安装', chatgpt: '助手', twiitch: '直播', music: '音乐 乐队',
  snapbook: '相册 照片 拍照', tiktok: '短视频', radio: '校园 广播',
};
const fold = (text: string) => text.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
export function findHandsetApps(available: readonly HandsetApp[], text: string) {
  const query = fold(text);
  return available.filter(id => !query || [handsetApps[id], aliases[id] ?? ''].some(field => fold(field).includes(query)));
}
