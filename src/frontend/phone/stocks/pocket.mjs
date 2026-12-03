import * as market from '../../../runtime/stock-market/market.mjs';
import {phoneRequestId} from '../request-id';
import * as art from './graphics.mjs';

const {icon,logo,company,escapeText:e,trendLine} = art;
const formatNumber = new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
const num = value=>formatNumber.format(value);
const yen = value=>'¥'+num(value);
const clock = minute=>{
  const inDay=((minute%1440)+1440)%1440;
  return String(Math.floor(inDay/60)).padStart(2,'0')+':'+String(inDay%60).padStart(2,'0');
};
const tone = change=>change>0?'up':change<0?'down':'flat';
const pct = q=>q.change===0?'持平':(q.change>0?'涨 ':'跌 ')+Math.abs(q.pct).toFixed(2)+'%';
const sideText = side=>side==='buy'?'买入':'卖出';
const sessionText = {open:'交易中',preopen:'尚未开市',break:'午间休息',closed:'今日收市',weekend:'周末休市'};
const sectionNames = {market:'行情',watch:'关注',account:'我的'};
const allCodes = [...art.displayOrder,'T100'];
const periods = [['day','当日'],['five','近5天'],['month','近20天']];
const unitFor = code=>company(code).unit;
function iconButton(action,glyph,label,extra='') {
  return '<button type="button" class="tp-round" data-do="'+action+'" aria-label="'+e(label)+'" title="'+e(label)+'" '+extra+'>'+icon(glyph)+'</button>';
}
function empty(glyph,title,detail,action='',label='') {
  return '<div class="tp-empty"><span class="tp-empty-mark">'+icon(glyph)+'</span><h3>'+title+'</h3><p>'+detail+'</p>'+
    (action?'<button type="button" class="tp-secondary" data-do="'+action+'">'+label+'</button>':'')+'</div>';
}
function plotFrame(bars,kind,description,axisText) {
  const ticks = [bars[0],bars[Math.floor((bars.length-1)/2)],bars.at(-1)];
  return '<figure class="tp-plot">'+trendLine(bars.map(b=>b.close),kind,description)+
    '<figcaption class="tp-axis"><span>'+axisText(ticks[0])+'</span><span>'+(bars.length>2?axisText(ticks[1]):'')+'</span><span>'+(bars.length>1?axisText(ticks[2]):'')+'</span></figcaption></figure>';
}

// Only the handset adapter owns the clock, wallet, watchlist and transaction boundary.
export function mountPocketStocks(root,adapter,{initialCode=null}={}) {
  const doc = root.ownerDocument;
  const get = ()=>adapter.read();
  let tab='market', view=initialCode && allCodes.includes(initialCode)?'detail':'main';
  let code=view==='detail'?initialCode:null, returnTo='main', category='全部', query='', period='day', accountSection='positions';
  let ticket=null, receipt=null, pending=false, savingWatch=false, activeOwner=get().ownerKey;
  let toast='',toastTimer,closed=false,returnFocus=null,searchReturn='main';
  let cacheMinute, quotes=new Map(),series=new Map();
  const scrolls = new Map();
  let renderedKey='';
  const now = ()=>get().account.minute;
  const date = minute=>adapter.formatDate(minute);
  function resetQuoteCache() {
    if (cacheMinute!==now()) { cacheMinute=now(); quotes=new Map(); series=new Map(); }
  }
  function quote(c) {
    resetQuoteCache();
    if (!quotes.has(c)) quotes.set(c,market.quote(c,now()));
    return quotes.get(c);
  }
  function bars(c,range='day') {
    resetQuoteCache();
    const key=c+'-'+range;
    if (!series.has(key)) {
      let data;
      if (range==='day') {
        data=market.chartBars(c,now(),5,67);
        const lastDay=Math.floor(data.at(-1).at/1440);
        data=data.filter(b=>Math.floor(b.at/1440)===lastDay);
      } else data=market.chartBars(c,now(),1440,range==='five'?5:20);
      series.set(key,data);
    }
    return series.get(key);
  }
  function axisFor(range) { return bar=>range==='day'?clock(bar.at):date(bar.at).short; }
  function brandHeader() {
    return '<header class="tp-head"><div class="tp-brand"><span class="tp-mark">'+icon('brand')+'</span><div><h1>东都证券</h1><span class="tp-wordmark">TŌTO SECURITIES</span></div></div>'+
      iconButton('search','search','搜索公司或代码')+'</header>';
  }
  function subHeader(title,extra='') {
    return '<header class="tp-subhead">'+iconButton('back','back','返回')+'<h1>'+title+'</h1><div class="tp-sub-extra">'+extra+'</div></header>';
  }
  function session() {
    const status=market.marketSession(now());
    return '<span class="tp-session"><i class="'+(status==='open'?'is-open':'')+'"></i>'+sessionText[status]+'</span>';
  }
  function timeBar() {
    const when=date(now());
    return '<div class="tp-dateline"><span>'+icon('time')+e(when.label)+'<span class="tp-time-num">'+clock(now())+'</span></span></div>';
  }
  function hero() {
    const q=quote('T100'), data=bars('T100');
    return '<button type="button" data-do="open" data-code="T100" aria-label="查看东都精选组合详情" class="tp-hero">'+
      '<span class="tp-hero-art" aria-hidden="true"></span><span class="tp-hero-top"><span class="tp-overline"><i></i>市场速览</span>'+session()+'</span>'+
      '<span class="tp-hero-name">东都精选 <span>/ T100 · 组合'+(Math.floor(q.at/1440)!==Math.floor(now()/1440)?' · '+date(q.at).short:'')+'</span></span>'+
      '<span class="tp-quote-line"><strong class="tp-huge"><small>¥</small>'+num(q.close)+'</strong><span class="tp-hero-change">'+(q.change===0?'':icon(q.change>0?'up':'down'))+pct(q)+'</span></span>'+
      '<span class="tp-hero-plot">'+trendLine(data.map(b=>b.close),'hero','东都精选当日价格走势，最近价格 '+q.close+' 日元')+
      '<span class="tp-axis"><span>'+clock(data[0].at)+'</span><span>'+clock(data[Math.floor((data.length-1)/2)].at)+'</span><span>'+clock(data.at(-1).at)+'</span></span></span></button>';
  }
  function stockRow(c) {
    const item=company(c),q=quote(c),span=bars(c),spark=span.filter((_,i)=>i%2===0||i===span.length-1);
    return '<button type="button" class="tp-list-row" data-do="open" data-code="'+c+'" aria-label="查看'+item.name+'，每'+item.unit+yen(q.close)+'，'+pct(q)+'">'+
      logo(c)+'<span class="tp-row-name"><b>'+item.name+'</b><small><span class="tp-code">'+c+'</span><i>·</i>'+item.sector+'</small></span>'+
      '<span class="tp-spark tp-'+tone(q.change)+'">'+trendLine(spark.map(b=>b.close),'mini')+'</span>'+
      '<span class="tp-row-values"><strong>'+num(q.close)+'</strong><small class="tp-change tp-'+tone(q.change)+'">'+pct(q)+'</small></span></button>';
  }
  function list(codes) {return '<div class="tp-list">'+codes.map(stockRow).join('')+'</div>';}
  function marketPage() {
    const selected=art.displayOrder.filter(c=>category==='全部'||company(c).category===category);
    return '<div class="tp-mainpad">'+timeBar()+hero()+
      '<div class="tp-section-title"><h2>按行业看</h2><span>每股价格 · 日元</span></div>'+
      '<div class="tp-cats" aria-label="行业分类">'+art.categoryOrder.map(cat=>'<button type="button" class="tp-pill" data-do="category" data-cat="'+cat+'" aria-pressed="'+(cat===category)+'">'+cat+'</button>').join('')+'</div>'+
      list(selected)+'</div>';
  }
  function watchPage() {
    const saved=get().favorites.filter(c=>allCodes.includes(c));
    return '<div class="tp-mainpad tp-ownpage"><div class="tp-page-heading"><div><h2>我的关注</h2></div><span class="tp-counter">'+saved.length+'</span></div>'+
      (saved.length?'<div class="tp-section-title tp-list-label"><span>名称 / 代码</span><span>价格 · 日元</span></div>'+list(saved):
      empty('star','还没有关注的公司','看行情时，点公司页面右上角的星星就能收藏。','browse','去看行情'))+'</div>';
  }
  function positionRow(p) {
    const item=company(p.code);
    return '<button type="button" class="tp-list-row tp-position" data-do="open" data-code="'+p.code+'">'+logo(p.code)+
      '<span class="tp-row-name"><b>'+item.name+'</b><small>'+num(p.quantity)+' '+item.unit+' · 每'+item.unit+' '+yen(p.last)+'</small></span>'+
      '<span class="tp-row-values"><strong>'+yen(p.value)+'</strong><small class="tp-change tp-'+tone(p.profit)+'">'+(p.profit===0?'持平':(p.profit>0?'赚 ':'亏 ')+yen(Math.abs(p.profit)))+'</small></span></button>';
  }
  function historyRow(order) {
    const item=company(order.code), buy=order.side==='buy';
    return '<div class="tp-history-row"><span class="tp-order-stamp '+(buy?'tp-buy-stamp':'')+'">'+(buy?'买':'卖')+'</span>'+
      '<span class="tp-row-name"><b>'+item.name+'</b><small>'+date(order.at).short+' '+clock(order.at)+' · '+order.quantity+' '+item.unit+'</small></span>'+
      '<span class="tp-row-values"><strong>'+(buy?'−':'+')+yen(order.gross+(buy?1:-1)*order.fee)+'</strong><small>含手续费 '+yen(order.fee)+'</small></span></div>';
  }
  function accountPage() {
    const state=get(), account=state.account, summary=market.accountSummary(account);
    // A resting order can fill on a later day. Group only fills from the same order and minute.
    const byMinute=new Map();
    for (const f of account.fills) {
      const key=f.orderId+':'+f.at;
      const record=byMinute.get(key) ?? {code:f.code,side:f.side,at:f.at,quantity:0,gross:0,fee:0};
      record.quantity+=f.quantity;
      record.gross+=f.quantity*f.price;
      record.fee+=f.fee;
      byMinute.set(key,record);
    }
    const filled=[...byMinute.values()].reverse();
    const positions=summary.positions;
    return '<div class="tp-mainpad tp-ownpage"><div class="tp-page-heading"><div><h2>我的账户</h2></div><span class="tp-session-light">'+e(state.ownerName)+'</span></div>'+
      '<section class="tp-account-card"><span class="tp-hero-art" aria-hidden="true"></span><span class="tp-overline"><i></i>账户总额</span><strong class="tp-huge"><small>¥</small>'+num(summary.equity)+'</strong>'+
      '<div class="tp-balance-pair"><div><small>可用余额</small><b>'+yen(summary.availableCash)+'</b></div><div><small>股票现值</small><b>'+yen(summary.marketValue)+'</b></div></div>'+
      (summary.frozenCash?'<small class="tp-reserved">等待成交的资金 '+yen(summary.frozenCash)+'</small>':'')+'</section>'+
      '<div class="tp-services"><button type="button" class="tp-secondary" data-do="funds">'+icon('wallet')+'转入或转出</button><button type="button" class="tp-secondary" data-do="desk">'+icon('file')+'委托与日程</button></div>'+
      '<div class="tp-account-tabs" aria-label="账户内容"><button type="button" data-do="acct" data-section="positions" aria-pressed="'+(accountSection==='positions')+'">我持有的</button><button type="button" data-do="acct" data-section="history" aria-pressed="'+(accountSection==='history')+'">买卖记录</button></div>'+
      (accountSection==='positions'?(positions.length?'<div class="tp-list">'+positions.map(positionRow).join('')+'</div>':
        (summary.availableCash>0 ? empty('wallet','还没有买入股票','可以从 1 股开始买。','browse','去挑一家公司') : empty('wallet','还没有买入股票','从 Appie Pay 转入资金后，就可以买股票。','funds','从钱包转入'))):
        (filled.length?'<div class="tp-list">'+filled.map(historyRow).join('')+'</div>':
          empty('file','还没有成交记录','每次买卖完成后，都能在这里查看金额和手续费。')))+'</div>';
  }
  function searchResults() {
    const term=query.trim().toLowerCase();
    const codes=allCodes.filter(c=>{
      const item=company(c);
      return [item.name,c,item.sector,item.category,c==='T100'?'ETF 东都精选 ETF':''].join(' ').toLowerCase().includes(term);
    });
    return '<div class="tp-section-title tp-first-title"><h2>'+(term?'搜索结果':'全部行情')+'</h2><span>'+codes.length+' 项</span></div>'+
      (codes.length?list(codes):empty('search','没找到对应的公司','试试公司名、行业或四位代码。','clear','清除搜索'));
  }
  function searchPage() {
    return '<div class="tp-mainpad"><label class="tp-searchbox">'+icon('search')+'<input data-input="query" maxlength="60" type="search" inputmode="search" aria-label="搜索公司、行业或代码" placeholder="公司、行业或代码" value="'+e(query)+'"></label><div data-search-results>'+searchResults()+'</div></div>';
  }
  function detailPage() {
    const item=company(code),q=quote(code),data=bars(code,period);
    const summary=market.accountSummary(get().account), position=summary.positions.find(p=>p.code===code);
    const open=market.marketSession(now())==='open';
    const low=Math.min(...data.map(b=>b.close)), high=Math.max(...data.map(b=>b.close));
    return '<div class="tp-mainpad tp-detail"><div class="tp-detail-identity">'+logo(code)+'<div><h2>'+item.name+'</h2><p>'+code+'<i>·</i>'+item.sector+'</p></div></div>'+
      '<div class="tp-detail-price"><span class="tp-overline">每'+item.unit+'价格</span><strong class="tp-price"><small>¥</small>'+num(q.close)+'</strong><div class="tp-plain-change"><b class="tp-change tp-'+tone(q.change)+'">'+pct(q)+'</b><span>'+(q.change===0?'和上个交易日一样':'比上个交易日'+(q.change>0?'贵':'便宜')+' '+num(Math.abs(q.change))+' 日元')+'</span></div></div>'+
      '<section class="tp-chart-card"><div class="tp-chart-head"><h3>价格走势</h3><div class="tp-period">'+periods.map(([key,label])=>'<button type="button" data-do="period" data-range="'+key+'" aria-pressed="'+(period===key)+'">'+(key==='day'&&Math.floor(q.at/1440)!==Math.floor(now()/1440)?'最近一天':label)+'</button>').join('')+'</div></div>'+
      plotFrame(data,'detail',item.name+'价格走势，最低 '+low+' 日元，最高 '+high+' 日元',axisFor(period))+
      '<div class="tp-range"><span>图中最低 <b>'+yen(low)+'</b></span><span>图中最高 <b>'+yen(high)+'</b></span></div></section>'+
      '<section class="tp-about"><h3>'+(code==='T100'?'这份组合':'公司简介')+'</h3><p>'+item.blurb+'</p></section>'+
      '<div class="tp-own-line"><span>我持有的</span><strong>'+num(position?.quantity||0)+' '+item.unit+'</strong></div>'+
      ((!open||!get().canTrade)?'<p class="tp-note">'+(!open?sessionText[market.marketSession(now())]+'，开市后可买卖。':'当前账户仅可查看。')+'</p>':'')+'</div>';
  }
  function navigation() {
    return '<nav class="tp-nav" aria-label="主导航">'+Object.entries(sectionNames).map(([key,label])=>'<button type="button" data-do="tab" data-tab="'+key+'" '+(key===tab?'aria-current="page"':'')+'><span>'+icon(key==='watch'?'star':key==='account'?'wallet':'market')+'</span><b>'+label+'</b></button>').join('')+'</nav>';
  }
  function tradeBar() {
    const s=get(),available=market.marketSession(now())==='open'&&s.canTrade;
    const held=market.accountSummary(s.account).positions.find(p=>p.code===code)?.available??0;
    return '<div class="tp-tradebar"><button type="button" class="tp-secondary" data-do="trade" data-side="sell" '+(!available||held<1?'disabled':'')+'>卖出</button><button type="button" class="tp-primary" data-do="trade" data-side="buy" '+(!available?'disabled':'')+'>买入</button></div>';
  }

  function tradeMath() {
    const {account,canTrade}=get(), {side}=ticket;
    const base={code,side,kind:'market',limit:null};
    const available=market.accountSummary(account),owned=available.positions.find(p=>p.code===code)?.available??0;
    const quantity=/^[1-9]\d{0,3}$/.test(String(ticket.quantity))?Number(ticket.quantity):0;
    const depth=market.bookLevels(account,code,side).reduce((n,b)=>n+b.quantity,0);
    const max=Math.min(depth,market.maxOrderQuantity(account,base));
    const estimate=quantity?market.estimateOrder(account,{...base,quantity}):null;
    let error='';
    if (!canTrade) error='当前账户仅可查看。';
    else if (market.marketSession(account.minute)!=='open') error='现在休市，开市后可以再试。';
    else if (!quantity) error='请输入 1 到 9,999 之间的整数。';
    else if (side==='sell'&&quantity>owned) error='你只有 '+num(owned)+' '+unitFor(code)+'可以卖出。';
    else if (!estimate || estimate.quantity<quantity) error='这次可成交的数量不足，请减少数量。';
    else if (side==='buy'&&estimate.total>available.availableCash) error='余额不足，最多可以买 '+num(max)+' '+unitFor(code)+'。';
    return {account,quantity,estimate,max,owned,available:available.availableCash,base,error};
  }
  function sheetDetails() {
    const m=tradeMath(),buy=ticket.side==='buy',unit=unitFor(code), est=m.estimate;
    const usable=est && est.quantity===m.quantity && m.quantity>0;
    return '<div class="tp-facts"><div><span>'+(buy?'可用余额':'可卖数量')+'</span><b>'+(buy?yen(m.available):num(m.owned)+' '+unit)+'</b></div>'+
      '<div><span>手续费</span><b>'+(usable?yen(est.fee):'—')+'</b></div><div class="tp-total"><span>'+(buy?'预计支出':'预计收到')+'</span><strong>'+(usable?yen(est.total):'—')+'</strong></div></div>'+
      '<p class="tp-sheet-error" aria-live="polite">'+e(ticket.error||m.error)+'</p>'+
      (buy && m.max===0 && get().canTrade && m.available<(market.estimateOrder(m.account,{...m.base,quantity:1})?.total??0) ? '<button type="button" class="tp-text-button" data-do="funds">从 Appie Pay 转入</button>' : '')+
      '<button type="submit" class="tp-primary tp-confirm" '+(m.error||pending?'disabled':'')+'>'+(pending?'正在确认…':'确认'+sideText(ticket.side))+'</button>';
  }
  function sheet() {
    const item=company(code),unit=item.unit;
    if (receipt) {
      const buy=receipt.side==='buy',amount=receipt.gross+(buy?1:-1)*receipt.fee;
      return '<div class="tp-overlay"><section class="tp-sheet tp-done" role="dialog" aria-modal="true" aria-labelledby="tp-done-title" tabindex="-1"><div class="tp-handle"></div>'+
        '<span class="tp-done-mark">'+icon('check')+'</span><h2 id="tp-done-title">已'+sideText(receipt.side)+' '+receipt.quantity+' '+unit+'</h2><p>'+item.name+' · '+(buy?'实际支出 ':'实际收到 ')+yen(amount)+'</p>'+
        '<div class="tp-receipt"><span>含手续费 '+yen(receipt.fee)+'</span><span>可用余额 '+yen(market.accountSummary(get().account).availableCash)+'</span></div>'+
        '<button type="button" class="tp-primary" data-do="done">完成</button><button type="button" class="tp-text-button" data-do="to-account">查看我的账户</button></section></div>';
    }
    if (!ticket) return '';
    const m=tradeMath();
    return '<div class="tp-overlay"><form class="tp-sheet" role="dialog" aria-modal="true" aria-labelledby="tp-sheet-title" tabindex="-1" novalidate><div class="tp-handle"></div>'+
      '<div class="tp-sheet-title"><div><p class="tp-kicker">'+e(get().ownerName)+' · '+code+'</p><h2 id="tp-sheet-title">'+sideText(ticket.side)+item.name+'</h2></div>'+iconButton('dismiss','close','关闭确认窗口')+'</div>'+
      '<label class="tp-quantity-label" for="tp-quantity">'+(ticket.side==='buy'?'买入数量':'卖出数量')+'（'+unit+'）</label>'+
      '<div class="tp-stepper"><button type="button" aria-label="减少一'+unit+'" data-do="step" data-delta="-1">'+icon('minus')+'</button><input id="tp-quantity" data-input="quantity" inputmode="numeric" pattern="[0-9]*" type="text" maxlength="4" autocomplete="off" value="'+e(ticket.quantity)+'"><button type="button" aria-label="增加一'+unit+'" data-do="step" data-delta="1">'+icon('plus')+'</button></div>'+
      '<div class="tp-presets">'+[1,5,10,'max'].map(n=>'<button type="button" data-do="qty" data-value="'+n+'" '+((n==='max'&&m.max<1)?'disabled':'')+'>'+(n==='max'?'最大':n+' '+unit)+'</button>').join('')+'</div>'+
      '<div data-trade-details>'+sheetDetails()+'</div></form></div>';
  }
  function focused(selector) {
    const node=root.querySelector(selector);
    if (node) node.focus({preventScroll:true});
  }
  function setToast(message) {
    if (closed) return;
    toast=message;
    clearTimeout(toastTimer);
    const region=root.querySelector('.tp-toast');
    if (region) region.textContent=message;
    toastTimer=setTimeout(()=>{toast='';const node=root.querySelector('.tp-toast');if(node)node.textContent='';},2600);
  }
  function render() {
    if (closed) return;
    const oldFlow=root.querySelector('.tp-flow');
    if (oldFlow) scrolls.set(renderedKey,oldFlow.scrollTop);
    const oldCat=root.querySelector('.tp-cats')?.scrollLeft||0;
    const oldFocus=root.getRootNode().activeElement || doc.activeElement;
    const focusAction=root.contains(oldFocus)?oldFocus.closest?.('[data-do]')?.dataset:null;
    const inputFocus=root.contains(oldFocus)?oldFocus.dataset?.input:null;
    const cursor=inputFocus?oldFocus.selectionStart:null;
    const isModal=!!(ticket||receipt);
    renderedKey=view==='detail'?'detail-'+code:view==='main'?'main-'+tab:'search';
    const saved=get().favorites.includes(code);
    const top=view==='main'?brandHeader():view==='search'?subHeader('搜索'):subHeader('行情详情',
      iconButton('favorite','star',saved?'取消关注':'加入关注','aria-pressed="'+saved+'"'));
    const contents=view==='detail'?detailPage():view==='search'?searchPage():tab==='market'?marketPage():tab==='watch'?watchPage():accountPage();
    const footer=view==='detail'?tradeBar():view==='search'?'':navigation();
    root.innerHTML='<div class="tp-app"><div class="tp-screen" '+(isModal?'inert':'')+'>'+top+'<main class="tp-flow" tabindex="-1">'+contents+'</main>'+footer+'</div>'+
      (isModal?sheet():'')+'<div class="tp-toast" role="status" aria-live="polite">'+e(toast)+'</div></div>';
    const flow=root.querySelector('.tp-flow');
    flow.scrollTop=scrolls.get(renderedKey)||0;
    const cats=root.querySelector('.tp-cats');if(cats) cats.scrollLeft=oldCat;
    if (inputFocus && root.querySelector('[data-input="'+inputFocus+'"]') && (!isModal||inputFocus==='quantity')) {
      const el=root.querySelector('[data-input="'+inputFocus+'"]');el.focus({preventScroll:true});if(cursor!=null)try{el.setSelectionRange(cursor,cursor);}catch{}
    } else if (isModal) focused('.tp-sheet');
    else if (focusAction) {
      const controls=[...root.querySelectorAll('[data-do]')];
      const match=controls.find(el=>Object.entries(focusAction).every(([k,v])=>el.dataset[k]===v));
      match?.focus({preventScroll:true});
    }
  }
  function closeSheet() {
    if (pending) return;
    ticket=null;receipt=null;render();
    if(returnFocus) focused(returnFocus);
    returnFocus=null;
  }
  function back() {
    if (ticket||receipt) { closeSheet();return true; }
    if (view==='detail') { view=returnTo;code=null;render();return true; }
    if (view==='search') { view=searchReturn;render();focused('[data-do="search"]');return true; }
    return false;
  }
  function updateSheetInput() {
    const node=root.querySelector('[data-trade-details]');
    if (node) node.innerHTML=sheetDetails();
  }
  function changeQuantity(value) {
    ticket.quantity=String(value);ticket.error='';
    const input=root.querySelector('[data-input="quantity"]');if(input) input.value=ticket.quantity;
    updateSheetInput();
  }
  async function submitTrade() {
    if (pending || !ticket) return;
    const m=tradeMath();
    if (m.error) {updateSheetInput();return;}
    if (ticket.revision!==m.account.revision || ticket.minute!==m.account.minute) {
      ticket.revision=m.account.revision;ticket.minute=m.account.minute;ticket.error='价格或余额刚刚更新，请核对后再确认。';ticket.id=phoneRequestId();
      updateSheetInput();return;
    }
    pending=true;ticket.error='';const submitted=ticket,ownerAtSubmit=activeOwner;
    const command={type:'stock_trade',minute:ticket.minute,revision:ticket.revision,trade:{type:'submit',...m.base,quantity:m.quantity}};
    updateSheetInput();
    try {
      const result=await adapter.submit(command,{ownerKey:ownerAtSubmit,requestId:ticket.id,orderNumber:m.account.nextId});
      if(closed||get().ownerKey!==ownerAtSubmit||ticket!==submitted) return;
      receipt=result;ticket=null;
    } catch(error) {
      if (ticket===submitted) {ticket.error=error.message||'这次买卖没有完成。';ticket.revision=get().account.revision;ticket.minute=now();ticket.id=phoneRequestId();}
    } finally { pending=false;render(); }
  }
  async function handleAction(button) {
    const a=button.dataset.do;
    if (pending && (ticket||receipt)) return;
    if (a==='tab'||a==='browse'||a==='to-account') {tab=a==='tab'?button.dataset.tab:a==='browse'?'market':'account';view='main';ticket=null;receipt=null;code=null;scrolls.delete('main-'+tab);accountSection='positions';render();return;}
    if (a==='category') {category=button.dataset.cat;render();return;}
    if (a==='open') {returnTo=view;view='detail';code=button.dataset.code;period='day';scrolls.delete('detail-'+code);render();focused('.tp-flow');return;}
    if (a==='back') {back();return;}
    if (a==='search') {searchReturn=view;view='search';query='';scrolls.delete('search');render();focused('[data-input="query"]');return;}
    if (a==='clear') {query='';render();focused('[data-input="query"]');return;}
    if (a==='period') {period=button.dataset.range;render();return;}
    if (a==='acct') {accountSection=button.dataset.section;render();return;}
    if (a==='favorite') {
      if (savingWatch) return;savingWatch=true;
      const add=!get().favorites.includes(code);
      try {await adapter.setFavorite(code,add);render();setToast(add?'已加入关注':'已取消关注');}
      catch(error){setToast(error.message||'关注列表未能保存。');}
      finally{savingWatch=false;}return;
    }
    if (a==='funds'||a==='desk') {
      if (ticket) {ticket=null;render();}
      adapter.openService(a);
      return;
    }
    if (a==='trade') {
      const s=get();if(!s.canTrade||market.marketSession(now())!=='open')return;
      ticket={side:button.dataset.side,quantity:'1',error:'',revision:s.account.revision,minute:now(),id:phoneRequestId()};
      returnFocus='[data-do="trade"][data-side="'+ticket.side+'"]';render();return;
    }
    if (a==='step'&&ticket) {changeQuantity(Math.max(1,Math.min(9999,(Number(ticket.quantity)||0)+Number(button.dataset.delta))));return;}
    if (a==='qty'&&ticket) {changeQuantity(button.dataset.value==='max'?tradeMath().max:button.dataset.value);return;}
    if (a==='dismiss'||a==='done') closeSheet();
  }
  function onClick(event) {
    if (event.target.classList?.contains('tp-overlay')) {closeSheet();return;}
    const button=event.target.closest?.('button[data-do]');
    if (button && !button.disabled && root.contains(button)) void handleAction(button);
  }
  function onInput(event) {
    const input=event.target;
    if (input.dataset.input==='query') {
      query=input.value;root.querySelector('[data-search-results]').innerHTML=searchResults();
    } else if (input.dataset.input==='quantity'&&ticket) {ticket.quantity=input.value;ticket.error='';updateSheetInput();}
  }
  function onKey(event) {
    if(event.key==='Tab' && (ticket||receipt)){
      const controls=[...root.querySelectorAll('.tp-sheet button:not(:disabled),.tp-sheet input')];
      const first=controls[0],last=controls.at(-1),focusedNode=root.getRootNode().activeElement||doc.activeElement;
      if(event.shiftKey && (focusedNode===first||focusedNode?.matches('.tp-sheet'))){event.preventDefault();last?.focus();}
      if(!event.shiftKey && focusedNode===last){event.preventDefault();first?.focus();}
    }
  }
  function onSubmit(event){event.preventDefault();void submitTrade();}
  const unsubscribe=adapter.subscribe(()=>{
    if (get().ownerKey!==activeOwner) {
      activeOwner=get().ownerKey;ticket=null;receipt=null;code=null;view='main';tab='market';category='全部';query='';scrolls.clear();toast='';
    }
    render();
  });
  root.addEventListener('click',onClick);root.addEventListener('input',onInput);root.addEventListener('keydown',onKey);root.addEventListener('submit',onSubmit);
  render();
  return {back,notify:setToast,destroy(){closed=true;clearTimeout(toastTimer);unsubscribe?.();root.removeEventListener('click',onClick);root.removeEventListener('input',onInput);root.removeEventListener('keydown',onKey);root.removeEventListener('submit',onSubmit);root.replaceChildren();}};
}
