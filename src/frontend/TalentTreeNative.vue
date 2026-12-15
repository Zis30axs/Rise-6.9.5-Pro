<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { talentTree } from '../runtime/talent-catalog';

type Node = ReturnType<typeof talentTree>[number] & { lit: boolean };
type Action = { action: 'close' | 'learn' | 'refund' | 'reset' | 'use' | 'note' | 'compose'; key?: string; use?: string; text?: string };
const props = defineProps<{
  view: {
    field?: string; label: string; name: string; points: number; earned: number;
    nodes: Node[]; obtained: string[]; awards: string[]; hidden: (readonly string[])[];
    suggestions: Record<string, string>;
    offers: { key: string; use: string; title: string; minutes: number; cost: number; blocked: string }[];
    research: number; aero: boolean; books: { id: string; title?: string; text?: string }[];
  };
  feedback: string;
  busy: boolean;
}>();
const emit = defineEmits<{ action: [value: Action] }>();
const close = ref<HTMLButtonElement>();
const panel = ref<HTMLElement>();
const branch = ref(0);
const selected = ref('');
const pending = ref<'reset' | 'refund'>();
const bookId = ref('');
const draft = ref('');
const stars = [[50, 17], [25, 49], [75, 49], [17, 81], [83, 81]];
const groups = computed(() => Array.from({ length: 5 }, (_, i) => props.view.nodes.slice(i * 5, i * 5 + 5)));
const current = computed(() => groups.value[branch.value]?.find(n => n.key === selected.value) ?? groups.value[branch.value]?.[0]);
const litCount = computed(() => props.view.nodes.filter(n => n.lit).length);
const prerequisite = computed(() => props.view.nodes.find(n => n.key === current.value?.requires));
const canLearn = computed(() => !!current.value?.available && !current.value.lit &&
  (!prerequisite.value || prerequisite.value.lit) && props.view.points >= current.value.cost);
const offers = computed(() => props.view.offers.filter(o => o.key === current.value?.key));
const suggestion = computed(() => current.value && props.view.suggestions[current.value.key]);
watch(() => props.view.field, field => { branch.value = field ? 0 : 1; selected.value = ''; }, { immediate: true });
function selectBranch(index: number) { branch.value = index; select(''); }
function select(key: string) { selected.value = key; pending.value = undefined; bookId.value = ''; }
function act(action: Action['action'], extras: Omit<Action, 'action'> = {}) { emit('action', { action, ...extras }); }
function confirm() {
  if (!pending.value || props.busy) return;
  act(pending.value, pending.value === 'refund' ? { key: current.value?.key } : {});
  pending.value = undefined;
}
function openBook(book: { id: string; text?: string }) { bookId.value = book.id; draft.value = book.text ?? ''; }
function keys(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault(); event.stopPropagation();
    if (pending.value) pending.value = undefined;
    else if (bookId.value) bookId.value = '';
    else act('close');
    return;
  }
  if (event.key !== 'Tab') return;
  const buttons = [...(panel.value?.querySelectorAll<HTMLElement>('button:not(:disabled), textarea:not(:disabled), summary') ?? [])]
    .filter(el => el.getClientRects().length);
  // In the parent ShadowRoot, document.activeElement is the host or even the helper iframe.
  if (event.shiftKey && event.target === buttons[0]) { event.preventDefault(); buttons.at(-1)?.focus(); }
  else if (!event.shiftKey && event.target === buttons.at(-1)) { event.preventDefault(); buttons[0]?.focus(); }
}
defineExpose({ focusClose: () => close.value?.focus({ preventScroll: true }) });
</script>

<template>
  <section ref="panel" class="tn" role="dialog" aria-modal="true" aria-label="天赋树" data-talent-native @keydown="keys">
    <header class="tn-head">
      <div><span class="tn-over">星见丘 · 成长档案</span><h2>✧ 天赋树</h2><small>{{ view.name }} · {{ view.label }}</small></div>
      <div class="tn-wallet"><b>{{ view.points }}</b> / {{ view.earned }} 点</div>
      <button ref="close" type="button" class="tn-close" aria-label="关闭天赋树" @click="act('close')">×</button>
    </header>
    <div class="tn-body">
      <nav class="tn-branches" aria-label="天赋分支">
        <button v-for="(nodes, i) in groups" :key="i" type="button" :aria-pressed="branch === i"
          @click="selectBranch(i)">{{ nodes[0]?.branch }}</button>
      </nav>
      <div class="tn-chart" aria-label="分支星图">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
          <ellipse cx="50" cy="51" rx="43" ry="42" stroke-dasharray=".3 1.55"/>
          <g v-for="(coords, index) in stars.slice(1)" :key="index" :class="{ 'tn-live': groups[branch][index+1]?.lit }">
            <path :d="'M'+stars[[0,0,1,2][index]].join(' ')+' L'+coords.join(' ')"/>
          </g>
        </svg>
        <button v-for="(node, index) in groups[branch]" :key="node.key" type="button" class="tn-star"
          :style="{ left: stars[index][0] + '%', top: stars[index][1] + '%' }"
          :data-talent-node="node.key" :aria-pressed="current?.key === node.key" :class="{ 'tn-lit': node.lit }"
          @click="select(node.key)"><span>{{ node.lit ? '✦' : '✧' }}</span><small>{{ node.title }}</small></button>
      </div>
      <article v-if="current" class="tn-card" :key="current.key">
        <span class="tn-over">{{ current.branch }} · {{ current.lit ? '已点亮' : current.cost + ' 点' }}</span>
        <h3>{{ current.title }}</h3><p>{{ current.flavor }}</p><p class="tn-effect">{{ current.effect }}</p>
        <p v-if="current.trait">{{ current.trait }}</p>
        <div class="tn-actions">
          <button v-if="current.lit" type="button" :disabled="busy" @click="pending = 'refund'">退回天赋点</button>
          <button v-else-if="!current.available" type="button" disabled>等待确认专业</button>
          <button v-else-if="prerequisite && !prerequisite.lit" type="button" @click="select(prerequisite.key)">查看前置：{{ prerequisite.title }}</button>
          <button v-else type="button" class="tn-primary" data-talent-learn :disabled="busy || !canLearn"
            @click="act('learn', { key: current.key })">{{ canLearn ? '点亮天赋' : '天赋点不足' }}</button>
          <button v-if="current.lit && suggestion" type="button" @click="act('compose', { key: current.key })">{{ current.title === '陪伴' ? '发起同行' : '写入行动' }}</button>
        </div>
        <p v-if="current.lit && current.key === 'company' && !suggestion">请先与身边的熟人交谈；每天最多一次。</p>
        <p v-if="current.lit && current.key === 'mathematics.project'">试算 {{ Math.min(view.research, 2) }} / 2 · 协会活动{{ view.aero ? '已完成' : '未参加' }}</p>
        <div v-if="offers.length" class="tn-practice">
          <button v-for="o in offers" :key="o.use" type="button" :disabled="busy || !!o.blocked" @click="act('use', { use: o.use })">
            <b>{{ o.title }}</b><small>{{ o.minutes }} 分钟 · 精力 −{{ o.cost }}{{ o.blocked ? ' · ' + o.blocked : '' }}</small>
          </button>
        </div>
        <div v-if="current.lit && current.key === 'excerpt'" class="tn-practice">
          <p v-if="!view.books.length">读完一本书后可记摘录。</p>
          <button v-for="book in view.books" :key="book.id" type="button" @click="openBook(book)">{{ book.title || book.id }}</button>
          <template v-if="bookId">
            <textarea v-model="draft" maxlength="200" rows="3" aria-label="读书摘录" />
            <button type="button" :disabled="busy || !draft.trim()" @click="act('note', { key: bookId, text: draft.trim() })">保存摘录</button>
          </template>
        </div>
      </article>
      <p v-if="feedback" class="tn-feedback" role="status">{{ feedback }}</p>
      <details class="tn-log">
        <summary>成长记录 · 已点亮 {{ litCount }} / {{ view.nodes.length }}</summary>
        <ul v-if="view.obtained.length || view.awards.length"><li v-for="entry in [...view.obtained, ...view.awards]" :key="entry">{{ entry }}</li></ul>
        <div v-for="[title, hint, effect] in view.hidden" :key="title"><b>{{ title }}</b><p>{{ hint }} · {{ effect }}</p></div>
        <p v-if="!view.obtained.length && !view.awards.length && !view.hidden.length">有些星星，只在走过一段路后才会出现。</p>
        <button type="button" :disabled="busy || !litCount" @click="pending = 'reset'">重置已点亮天赋</button>
      </details>
    </div>
    <aside v-if="pending" class="tn-confirm" role="group" aria-label="确认退点">
      <b>{{ pending === 'reset' ? '重置全部已点亮天赋？' : '退回这个天赋及下游节点？' }}</b>
      <p>已获得的成长记录与使用冷却会保留。</p>
      <button type="button" @click="pending = undefined">取消</button>
      <button type="button" class="tn-primary" :disabled="busy" @click="confirm">确认退回</button>
    </aside>
  </section>
</template>
