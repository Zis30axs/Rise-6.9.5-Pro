<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import type { ShellActions, ShellModel } from '../types';
import { gameMinute, type PhoneNotification } from '../../runtime/protagonist-world';
import Glyph from './Glyph.vue';
import { phoneNoticeRows, phoneNoticeSource } from './notification-center';
import { dayLabel, minuteLabel, useHandset, whenLabel } from './session';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const { owner, act, run, error, working } = useHandset(props);
const query = ref(''), selectedId = ref('');
const search = ref<HTMLInputElement>(), heading = ref<HTMLElement>();
const rows = computed(() => phoneNoticeRows(props.model.state.protagonists?.devices[owner]?.notifications, 'mail'));
const unread = computed(() => rows.value.filter(row => !row.read).length);
const opened = computed(() => rows.value.find(row => row.id === selectedId.value));
const now = computed(() => gameMinute(props.model.state));
const busy = computed(() => working.value || props.model.busy || !!props.model.switchingProtagonist);
const source = (id: string) => phoneNoticeSource(id).label;
const subject = (id: string) => {
  const prefix = id.split(':', 1)[0];
  if (prefix === 'order') {
    if (id.endsWith(':arrived')) return '订单已送达';
    if (id.endsWith(':received')) return '订单已领取';
    if (id.endsWith(':refund')) return '订单取消与退款';
    return '订单付款回执';
  }
  if (prefix === 'stock-div') return '股息入账';
  if (prefix === 'allowance') return '本周生活费到账';
  if (prefix === 'interest') return '储蓄利息到账';
  return id.endsWith(':in') ? '收到转账' : '转账回执';
};
function receiptAmount(row: PhoneNotification) {
  if (row.id.startsWith('stock-div:')) return row.text.match(/派发股息\s*[¥￥]([\d.,]+)/)?.[1];
  return row.text.match(/([\d.,]+)\s*日元/)?.[1];
}
const visible = computed(() => {
  const needle = query.value.trim().toLocaleLowerCase();
  return needle ? rows.value.filter(row => [source(row.id), subject(row.id), row.text].some(t => t.toLocaleLowerCase().includes(needle))) : rows.value;
});
function markRead(id?: string) {
  if (!busy.value) void run(() => act({ type: 'read_notifications', inbox: 'mail', ...(id === undefined ? {} : { id }) }));
}
function open(row: PhoneNotification) {
  selectedId.value = row.id;
  if (!row.read) markRead(row.id);
  void nextTick(() => heading.value?.focus());
}
function back() {
  if (!selectedId.value) return false;
  selectedId.value = '';
  void nextTick(() => search.value?.focus({ preventScroll: true }));
  return true;
}
defineExpose({ back });
</script>

<template>
  <section class="hs-page mail" aria-label="邮箱收件箱">
    <p v-if="error" role="alert">{{ error }}</p>
    <template v-if="opened">
      <h2 ref="heading" class="mail-subject" tabindex="-1">{{ subject(opened.id) }} <span>收件箱</span></h2>
      <article class="mail-receipt" aria-label="回执摘要">
        <strong>{{ subject(opened.id) }}</strong>
        <dl>
          <div><dt>发件服务</dt><dd>{{ source(opened.id) }}</dd></div>
          <div v-if="receiptAmount(opened)"><dt>金额</dt><dd>¥{{ receiptAmount(opened) }}</dd></div>
        </dl>
      </article>
      <header class="mail-sender">
        <i class="mail-avatar" :data-source="opened.id.split(':', 1)[0]" aria-hidden="true"><Glyph :name="phoneNoticeSource(opened.id).glyph"/></i>
        <div><strong>{{ source(opened.id) }}</strong><small>发送给我</small></div>
        <time>{{ dayLabel(opened.at, now) }} {{ minuteLabel(opened.at) }}</time>
      </header>
      <p class="mail-body-text">{{ opened.text }}</p>
    </template>
    <template v-else>
      <label class="mail-search"><Glyph name="search"/><input ref="search" v-model="query" type="search" aria-label="搜索邮件" placeholder="搜索邮件"></label>
      <header class="mail-toolbar">
        <span>{{ unread ? unread + ' 封未读' : '收件箱' }}</span>
        <button v-if="unread" class="hs-chip" type="button" :disabled="busy" @click="markRead()">全部标为已读</button>
      </header>
      <ul v-if="visible.length" class="mail-list">
        <li v-for="row in visible" :key="row.id">
          <button class="mail-row" type="button" :data-mail-read="row.read" @click="open(row)">
            <i class="mail-avatar" :data-source="row.id.split(':', 1)[0]" aria-hidden="true"><Glyph :name="phoneNoticeSource(row.id).glyph"/></i>
            <span class="mail-row-text"><strong>{{ source(row.id) }}</strong><span>{{ subject(row.id) }}</span><small>{{ row.text }}</small></span>
            <time>{{ whenLabel(row.at, now) }}</time>
            <span v-if="!row.read" class="mail-dot" aria-label="未读"></span>
          </button>
        </li>
      </ul>
      <p v-else class="mail-empty">{{ query.trim() ? '没有找到相关邮件' : '还没有邮件。银行、订单和证券回执会送到这里。' }}</p>
    </template>
  </section>
</template>

<style scoped>
.mail { gap: 12px; }
.mail-search { display:flex; align-items:center; gap:9px; padding:0 13px; min-height:42px; border-radius:24px; background:var(--hs-fill); color:var(--hs-muted); }
.mail-search svg { flex:none; width:17px; height:17px; }
.mail-search input { min-width:0; width:100%; background:none; border:0; color:var(--hs-fg); padding:9px 0; }
.mail-search:focus-within { outline:2px solid var(--hs-accent); outline-offset:1px; }
.mail-toolbar,.mail-sender { display:flex; align-items:center; gap:9px; }
.mail-toolbar { justify-content:space-between; color:var(--hs-muted); font-size:12px; }
.mail-list { margin:0; padding:0; list-style:none; }
.mail-list li + li { border-top:1px solid var(--hs-line); }
.mail-row { position:relative; display:grid; align-items:start; grid-template-columns:36px minmax(0,1fr) auto; gap:9px; width:100%; padding:11px 0; text-align:left; background:transparent; border-radius:0; font-weight:400; }
.mail-row-text { display:grid; gap:3px; min-width:0; }
.mail-row-text > * { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.mail-row-text strong,.mail-sender strong { font-size:13px; font-weight:650; }
.mail-row-text span { font-size:13px; }
.mail-row-text small,.mail-sender small { font-size:12px; color:var(--hs-muted); }
.mail-row[data-mail-read=false] :is(strong,span) { font-weight:750; }
.mail-row time,.mail-sender time { color:var(--hs-muted); font-size:11px; white-space:nowrap; }
.mail-sender time { margin-inline-start:auto; }
.mail-dot { position:absolute; right:2px; top:34px; width:7px; height:7px; border-radius:50%; background:var(--hs-accent); }
.mail-avatar { width:36px; height:36px; flex:none; display:grid; place-items:center; border-radius:50%; background:#475b93; color:white; }
.mail-avatar[data-source=order] { background:#31736e; }
.mail-avatar[data-source=stock-div] { background:#875d36; }
.mail-avatar svg { width:18px; height:18px; }
.mail-subject { margin:3px 0; font-size:20px; }
.mail-sender div { display:grid; min-width:0; gap:2px; }
.mail-receipt { padding:17px 15px; border:1px solid var(--hs-line); background:var(--hs-card); border-radius:16px; }
.mail-receipt small,.mail-empty { color:var(--hs-muted); }
.mail-subject span { font-size:10px; font-weight:500; color:var(--hs-muted); border:1px solid var(--hs-line); padding:2px 4px; border-radius:4px; vertical-align:middle; }
.mail-receipt dl { display:grid; gap:12px; margin:14px 0 0; }
.mail-receipt dt { font-size:11px; color:var(--hs-muted); }
.mail-receipt dd { margin:3px 0 0; font-size:15px; }
.mail-body-text { padding:12px 1px; margin:0; border-top:1px solid var(--hs-line); line-height:1.65; }
.mail-empty { line-height:1.6; }
</style>
