<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import type { ShellActions, ShellModel } from '../types';
import { gameMinute, type PhoneNotification } from '../../runtime/protagonist-world';
import Glyph from './Glyph.vue';
import { gameCalendar } from '../../runtime/game-calendar';
import { phoneNoticeRows, phoneNoticeSource, phoneNoticeTarget, type PhoneNoticeTarget } from './notification-center';
import { dayLabel, minuteLabel, useHandset, whenLabel } from './session';

const props = defineProps<{ model: ShellModel; actions: ShellActions; initialId?: string }>();
const emit=defineEmits<{open:[page:PhoneNoticeTarget['page'],key:string,returnKey:string]}>();
const { owner, act, run, error, working } = useHandset(props);
const query = ref(''), selectedId = ref(props.initialId??'');
const host = ref<HTMLElement>(), heading = ref<HTMLElement>();
const sections = [
  {label:'全部', icon:'layers'}, {label:'未读', icon:'mail'}, {label:'钱包', icon:'card'},
  {label:'订单', icon:'receipt'}, {label:'证券', icon:'income'},
] as const;
const section=ref<typeof sections[number]['label']>('全部');
let scrollOffset=0;
let focused:HTMLButtonElement|undefined;
const sectionFor = (id:string) => id.startsWith('order:')||id.startsWith('event:') ? '订单' : id.startsWith('stock-div:') ? '证券' : '钱包';
function stamp(at:number) {
  const date=gameCalendar(Math.floor(at/1440)+1);
  return date.year+'年'+date.month+'月'+date.date+'日 '+minuteLabel(at);
}
const rows = computed(() => phoneNoticeRows(props.model.state.protagonists?.devices[owner]?.notifications, 'mail'));
const unread = computed(() => rows.value.filter(row => !row.read).length);
const opened = computed(() => rows.value.find(row => row.id === selectedId.value));
const target = computed(() => opened.value ? phoneNoticeTarget(props.model.state,owner,opened.value.id) : null);
const now = computed(() => gameMinute(props.model.state));
const busy = computed(() => working.value || props.model.busy || !!props.model.switchingProtagonist);
const source = (id: string) => phoneNoticeSource(id).label;
const subject = (id: string) => {
  const prefix = id.split(':', 1)[0];
  if(prefix==='event')return id.endsWith(':attended')?'现场签到回执':id.endsWith(':expired')?'活动票已过期':id.endsWith(':cancelled')?'活动报名已取消':'活动预约凭证';
  if (prefix === 'order') {
    if (id.endsWith(':arrived')) return '订单已送达';
    if (id.endsWith(':received')) return '订单已领取';
    if (id.endsWith(':refund')) return '订单取消与退款';
    return '订单付款回执';
  }
  if (prefix === 'stock-div') return '股息入账';
  if (prefix === 'allowance') return '本周生活费到账';
  if (prefix === 'finance') return '钱包业务回执';
  if (prefix === 'interest') return '储蓄利息到账';
  return id.endsWith(':in') ? '收到转账' : '转账回执';
};
function receiptAmount(row: PhoneNotification) {
  if (row.id.startsWith('stock-div:')) return row.text.match(/派发股息\s*[¥￥]([\d.,]+)/)?.[1];
  return row.text.match(/([\d.,]+)\s*日元/)?.[1];
}
const visible = computed(() => {
  const needle = query.value.trim().toLocaleLowerCase();
  return rows.value.filter(row => {
    if (section.value==='未读' && row.read) return false;
    if (section.value!=='全部' && section.value!=='未读' && sectionFor(row.id)!==section.value) return false;
    return !needle || [source(row.id), subject(row.id), row.text].some(t => t.toLocaleLowerCase().includes(needle));
  });
});
function markRead(id?: string) {
  if (!busy.value) void run(() => act({ type: 'read_notifications', inbox: 'mail', ...(id === undefined ? {} : { id }) }));
}
function open(row: PhoneNotification, event: Event) {
  const scroller=host.value?.parentElement;
  scrollOffset=scroller?.scrollTop??0;
  focused=event.currentTarget as HTMLButtonElement;
  selectedId.value = row.id;
  if (!row.read) markRead(row.id);
  void nextTick(() => {
    if (scroller) scroller.scrollTop=0;
    heading.value?.focus({preventScroll:true});
  });
}
function back() {
  if (!selectedId.value) return false;
  selectedId.value = '';
  void nextTick(() => {
    const list=host.value;
    if (list?.parentElement) list.parentElement.scrollTop=scrollOffset;
    const button=Array.from(list?.querySelectorAll<HTMLButtonElement>('.mail-row')??[]).find(b=>b.dataset.item===focused?.dataset.item);
    (button??list?.querySelector<HTMLButtonElement>('[aria-pressed="true"]'))?.focus({preventScroll:true});
    focused=undefined;
  });
  return true;
}
defineExpose({ back });
</script>

<template>
  <section ref="host" class="hs-page mail" aria-label="邮箱收件箱">
    <p v-if="error" role="alert">{{error}}</p>
    <article v-if="opened" class="mail-letter">
      <header class="mail-sender">
        <i class="mail-avatar" :data-kind="sectionFor(opened.id)" aria-hidden="true"><Glyph :name="phoneNoticeSource(opened.id).glyph"/></i>
        <div><strong>{{source(opened.id)}}</strong>
          <small>发送给我 · {{dayLabel(opened.at,now)}} {{minuteLabel(opened.at)}}</small></div>
      </header>
      <h2 ref="heading" tabindex="-1">{{subject(opened.id)}}</h2>
      <p class="mail-body-text">{{opened.text}}</p>
      <section class="mail-receipt" :data-kind="sectionFor(opened.id)" aria-label="回执摘要">
        <div class="mail-receipt-top"><Glyph name="receipt"/><b>电子回执</b><small>{{sectionFor(opened.id)}}</small></div>
        <strong v-if="receiptAmount(opened)">¥{{receiptAmount(opened)}}</strong>
        <dl>
          <div><dt>类型</dt><dd>{{subject(opened.id)}}</dd></div>
          <div><dt>发件服务</dt><dd>{{source(opened.id)}}</dd></div>
          <div><dt>日期</dt><dd>{{stamp(opened.at)}}</dd></div>
        </dl>
      </section>
      <button v-if="target" type="button" class="mail-route" :disabled="busy" @click="emit('open',target.page,target.key,opened.id)">
        {{target.label}}<Glyph name="next"/>
      </button>
      <button v-if="!opened.read" type="button" class="mail-retry" :disabled="busy" @click="markRead(opened.id)">标为已读</button>
    </article>
    <template v-else>
      <header class="mail-toolbar">
        <h2>收件箱</h2>
        <button v-if="unread" class="mail-mark" type="button" :disabled="busy" @click="markRead()">全部标为已读</button>
      </header>
      <label class="mail-search"><Glyph name="search"/><input v-model="query" type="search" aria-label="搜索邮件" placeholder="搜索邮件"></label>
      <nav class="mail-filters" aria-label="筛选邮件">
        <button v-for="s in sections" :key="s.label" type="button" :aria-pressed="section===s.label" :data-kind="s.label" @click="section=s.label">
          <Glyph :name="s.icon"/>{{s.label}}
        </button>
      </nav>
      <ul v-if="visible.length" class="mail-list">
        <li v-for="row in visible" :key="row.id">
          <button class="mail-row" type="button" :data-mail-read="row.read" :data-item="row.id" @click="open(row,$event)">
            <i class="mail-avatar" :data-kind="sectionFor(row.id)" aria-hidden="true"><Glyph :name="phoneNoticeSource(row.id).glyph"/></i>
            <span class="mail-row-text">
              <span class="mail-row-from"><strong>{{source(row.id)}}</strong><time>{{whenLabel(row.at,now)}}</time><Glyph name="next"/></span>
              <span class="mail-subject">{{subject(row.id)}}</span>
              <small>{{row.text}}</small>
            </span>
            <span v-if="!row.read" class="mail-dot" aria-label="未读"></span>
          </button>
        </li>
      </ul>
      <section v-else class="mail-empty">
        <svg v-if="!query.trim()" aria-hidden="true" class="mail-envelope" viewBox="0 0 184 134" fill="none">
          <ellipse cx="93" cy="123" rx="64" ry="5" fill="currentColor" opacity=".08"/>
          <path d="M33 52 84 16a14 14 0 0 1 16 0l51 36v61H33Z" fill="#398ae5"/>
          <g class="mail-insert">
            <rect x="45" y="28" width="94" height="78" rx="7" fill="#fdfeff" stroke="#d9e9ff"/>
            <path d="M57 46h28M57 55h56M57 64h44" stroke="#b3cbee" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M112 33h20v18h-20z" fill="#86b4ef" stroke="#fff" stroke-width="2.5" stroke-dasharray="2 2"/>
            <path d="m115 48 6-8 3 5 3-3 3 6" fill="#cddffc"/>
          </g>
          <path d="m33 52 59 39 59-39v58q0 8-8 8H41q-8 0-8-8Z" fill="#73aff6"/>
          <path d="M35 115 84 78q8-6 16 0l49 37q-2 3-7 3H42q-5 0-7-3" fill="#94c3ff"/>
          <path d="M25 36h-9m-3 8H5m160 26h10m-8-8h5" stroke="currentColor" stroke-width="2" opacity=".65" stroke-linecap="round"/>
        </svg>
        <h3>{{query.trim()?'没有找到相关邮件':section==='未读'?'没有未读邮件':section==='全部'?'还没有邮件。':'没有'+section+'回执'}}</h3>
        <p v-if="!query.trim()&&section==='全部'">银行、订单和证券回执会送到这里。</p>
        <button v-else type="button" @click="section='全部';query=''">查看全部邮件</button>
      </section>
      <footer v-if="rows.length" class="mail-count" role="status">{{rows.length}} 封邮件 · {{unread}} 封未读</footer>
    </template>
  </section>
</template>
