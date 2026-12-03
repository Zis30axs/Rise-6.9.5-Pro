import {INSTRUMENTS} from '../../../runtime/stock-market/market.mjs';

const paths = {
  brand: '<path fill="currentColor" stroke="none" d="M3 15.9 13.8 5h4.7L7.7 15.9zm.1 5.1L19.2 4.8H24L7.9 21zm9.5 0 11.3-11.3v4.8L17.4 21z"/>',
  market: '<path d="M4 19.5h16M5 15l4.2-4.4 3.5 2.8 6.8-7.5"/><path d="M15.7 5.9h3.8v3.8"/>',
  star: '<path d="m12 3.4 2.6 5.3 5.9.9-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.9z"/>',
  wallet: '<path d="M4 8V6.7A2.7 2.7 0 0 1 6.7 4h11.5v3.8M6.5 8h12.8a1.8 1.8 0 0 1 1.8 1.9v8.2a1.8 1.8 0 0 1-1.8 1.9H6.5A2.5 2.5 0 0 1 4 17.5v-12"/><path d="M21 12h-3.5a1.8 1.8 0 0 0 0 3.6H21"/>',
  search: '<circle cx="10.6" cy="10.6" r="6.8"/><path d="m16 16 4.4 4.4"/>',
  back: '<path d="m14.9 4.9-7 7.1 7 7.1"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  time: '<circle cx="12" cy="12" r="8.6"/><path d="M12 6.5v5.7l3.7 2.1"/>',
  up: '<path d="M5 16.5 16 5.5M8.6 5.5H16v7.4"/>',
  down: '<path d="m5 6.5 11 11M8.6 17.5H16v-7.4"/>',
  plus: '<path d="M12 5.5v13M5.5 12h13"/>',
  minus: '<path d="M5.5 12h13"/>',
  check: '<path d="m4.7 12.4 4.9 4.8L19.6 7"/>',
  file: '<path d="M6 3.9h12v16.8l-3-1.8-3 1.8-3-1.8-3 1.8zM9 8h6M9 11.8h5"/>',
};
export function icon(name, cls = '') {
  return '<svg aria-hidden="true" focusable="false" class="tp-icon '+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(paths[name] || '')+'</svg>';
}

// Stable game codes are the only keys used for trades. The labels below are presentation.
const marks = {
  '4827': ['文娱','音乐与传媒','演出、节目和音乐内容都属于它的业务。','#eeeafb','#59498c',
    '<path fill="currentColor" d="M17.9 4.2a10.5 10.5 0 1 0 9.6 16.2A10.1 10.1 0 0 1 17.9 4.2Z"/><path fill="currentColor" d="m23.2 4 1 3.2 3.1 1-3.1 1-1 3.3-1-3.3-3.1-1 3.1-1z"/>'],
  '2874': ['生活','食品饮料','从便利店的饭团到货架上的饮料，都属于这一行。','#e3eedb','#456a31',
    '<path fill="currentColor" d="M16.6 22.5c-1.1-10 3.6-15.7 12-16.5.7 8.3-3.3 15.1-12 16.5ZM14.7 24.1C7.2 23.9 3.4 19 3.3 13c6.8 0 11.4 4.1 11.4 11.1Z"/><path d="m12.1 28 9.8-15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'],
  '6418': ['科技','电子设备','生产家电和电子设备里用到的零部件。','#e1ecf7','#315e89',
    '<path fill="currentColor" d="M8 5.4h5v21.2H8zM15.1 5.4h6.3l-7.1 10 10.4 11.2h-7l-8.2-10.7z"/><path d="M21.4 5.4H26l-5.9 8.1h-4.6z" fill="currentColor" opacity=".45"/>'],
  '9136': ['交通','运输物流','用货车和仓库把商品送到城市里的店铺。','#fbe8d9','#95562a',
    '<path fill="currentColor" d="m4 11 10-5.4 11 5.4-10.7 5.8zm0 3.8 9 4.8v7.1l-9-4.9zm11.8 4.8 9.2-5v7.1l-9.2 5z"/><path d="M23.5 6.3h4.4M25 9.3h4.1" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/>'],
  '7642': ['生活','日用零售','负责日用品从供货商到零售店之间的采购和流通。','#f7efcd','#8b6b19',
    '<path fill="currentColor" d="M5 9.5 16 4l11 5.5L16 15zM5 15.5l3.5-1.8 7.5 3.8 7.5-3.8 3.5 1.8L16 21zM5 21.5l3.5-1.8 7.5 3.8 7.5-3.8 3.5 1.8L16 27z"/>'],
  '3516': ['健康','医药健康','研究和生产药品，属于日常医疗相关的公司。','#f8e6e9','#984a62',
    '<path d="M13 4.9h6v8.2h8.1v6H19v8h-6v-8H4.9v-6H13z" fill="currentColor"/><path d="m20.9 6.2 4.6 4.5" stroke="currentColor" stroke-width="2.5"/>'],
  '6953': ['科技','芯片制造','制作电脑、手机等电子设备用到的芯片。','#e6e9fc','#525e9b',
    '<rect x="9" y="9" width="14" height="14" rx="2.4" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M12.3 4.5v4m7.4-4v4m-7.4 15v4m7.4-4v4m3.8-15h4m-4 7.4h4m-23-7.4h4m-4 7.4h4" stroke="currentColor" stroke-width="2.3"/><path d="m16 11.6 1.1 3.3 3.4 1.1-3.4 1.1-1.1 3.3-1.1-3.3-3.4-1.1 3.4-1.1z" fill="currentColor"/>'],
  T100: ['组合','多家公司组合','把多家公司的股票放在一起，可以按份买卖。','#dff0bd','#335b36',paths.brand.replace('stroke="none"','stroke="none" transform="translate(1 1) scale(1.22)"')],
};
export function company(code) {
  const item = INSTRUMENTS.find(i=>i.code===code);
  const [category,sector,blurb,bg,ink,mark] = marks[code] ??
    ['其他',item.sector,item.sector,'#e6ecd8','#426040',paths.market];
  return {code,category,sector,blurb,name:item.name.replace(/\s+ETF$/u,''),bg,ink,mark,unit:code==='T100'?'份':'股'};
}
const preferredOrder = ['4827','2874','6418','9136','7642','3516','6953'];
const companies = INSTRUMENTS.filter(item=>item.code!=='T100').map(item=>item.code);
export const displayOrder = [...new Set([...preferredOrder.filter(code=>companies.includes(code)), ...companies])];
const categories = new Set(companies.map(code => company(code).category));
const orderedCategories = ['生活','科技','文娱','交通','健康'].filter(label=>categories.has(label));
export const categoryOrder = ['全部', ...new Set([...orderedCategories, ...categories])];
export function logo(code) {
  const item = company(code);
  return '<span class="tp-logo" style="--logo-bg:'+item.bg+';--logo-ink:'+item.ink+'"><svg aria-hidden="true" focusable="false" viewBox="0 0 32 32">'+item.mark+'</svg></span>';
}
export function escapeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
export function trendLine(values, kind, description = '') {
  if (!values.length) return '';
  const width = kind==='mini' ? 58 : 320;
  const height = kind==='mini' ? 24 : kind==='hero' ? 56 : 104;
  const pad = kind==='mini' ? 2 : 6;
  const min = Math.min(...values), max = Math.max(...values);
  const points = values.map((price, i) => {
    const x = values.length===1 ? width/2 : pad + (width-2*pad)*i/(values.length-1);
    const y = max===min ? height/2 : pad+(height-2*pad)*(max-price)/(max-min);
    return [x.toFixed(2),y.toFixed(2)];
  });
  const d = points.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ');
  const [lastX,lastY] = points.at(-1);
  const grid = kind==='mini' ? '' : [.12,.5,.88].map(frac=>'<path class="tp-gridline" d="M0 '+(height*frac)+' H'+width+'"/>').join('');
  const area = kind==='mini' ? '' : '<path class="tp-area" d="'+d+'V'+height+'H'+points[0][0]+'Z"/>';
  const dot = kind==='mini' ? '' : '<circle cx="'+lastX+'" cy="'+lastY+'" r="5.8" fill="currentColor" opacity=".22"/><circle cx="'+lastX+'" cy="'+lastY+'" r="2.8" fill="currentColor"/>';
  const access = kind==='mini'?'aria-hidden="true"':'role="img" aria-label="'+escapeText(description)+'"';
  return '<svg class="tp-trend tp-trend-'+kind+'" '+access+' focusable="false" viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="none">'+grid+area+'<path d="'+d+'" class="tp-line"/>'+dot+'</svg>';
}
