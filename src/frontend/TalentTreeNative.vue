<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import TalentSky from './TalentSky.vue';
import { icons } from './talent-icons';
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
const cancel = ref<HTMLButtonElement>();
const inspector = ref<HTMLElement>();
// x and y as percentages of the map, then compass bearing in degrees.
const stars = [[50, 16, 0], [25, 45, -82], [75, 45, 82], [17, 75, -122], [83, 75, 122]];
const emblems = ['cap', 'talk', 'compass', 'moon', 'energy'];
const groups = computed(() => emblems.map((_, i) => props.view.nodes.slice(i * 5, i * 5 + 5)));
const nodes = computed(() => groups.value[branch.value]);
const current = computed(() => nodes.value.find(n => n.key === selected.value) ?? nodes.value[0]);
const litCount = computed(() => props.view.nodes.filter(n => n.lit).length);
const parent = (node: Node) => nodes.value.find(n => n.key === node.requires);
const labels = { lit: '已点亮', pending: '待选专业', locked: '未解锁', ready: '可点亮', short: '点数不足' };
function status(node: Node) {
  if (node.lit) return 'lit';
  if (!node.available) return 'pending';
  if (node.requires && !parent(node)?.lit) return 'locked';
  return props.view.points >= node.cost ? 'ready' : 'short';
}
// Follow the catalog, with a hard bound even if a future prerequisite points back to itself.
const route = computed(() => {
  const path: Node[] = [];
  for (let node: Node | undefined = current.value; node && path.length < nodes.value.length; node = parent(node))
    path.unshift(node);
  return path;
});
const prerequisite = computed(() => route.value.find(n => !n.lit && n.key !== current.value.key));
const remaining = computed(() => route.value.reduce((sum, n) => sum + (n.lit ? 0 : n.cost), 0));
const links = computed(() => nodes.value.flatMap((node, i) => {
  const source = nodes.value.findIndex(n => n.key === node.requires);
  if (source < 0) return [];
  const [x, y] = stars[source], [endX, endY] = stars[i];
  return [{ node, d: 'M' + x + ' ' + y + ' Q' + endX + ' ' + (y + 7) + ' ' + endX + ' ' + endY }];
}));
const offers = computed(() => current.value?.lit ? props.view.offers.filter(o => o.key === current.value.key) : []);
const suggestion = computed(() => current.value?.lit && ['company', 'subtext', 'introduce'].includes(current.value.key)
  ? props.view.suggestions[current.value.key] : undefined);
watch(() => props.view.field, field => selectBranch(field ? 0 : 1), { immediate: true });
function selectBranch(index: number) { branch.value = index; select(''); }
function select(key: string) {
  selected.value = key;
  pending.value = undefined;
  bookId.value = '';
  if (inspector.value) inspector.value.scrollTop = 0;
}
function ask(operation: 'refund' | 'reset') {
  pending.value = operation;
  nextTick(() => cancel.value?.focus({ preventScroll: true }));
}
function dismiss() {
  const selector = pending.value === 'reset' ? '.tn-log summary' : '.tn-actions button';
  pending.value = undefined;
  nextTick(() => panel.value?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }));
}
function act(action: Action['action'], extras: Omit<Action, 'action'> = {}) { emit('action', { action, ...extras }); }
function confirm() {
  if (!pending.value || props.busy) return;
  act(pending.value, pending.value === 'refund' ? { key: current.value?.key } : {});
  dismiss();
}
function openBook(book: { id: string; text?: string }) { bookId.value = book.id; draft.value = book.text ?? ''; }
function keys(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault(); event.stopPropagation();
    if (pending.value) dismiss();
    else if (bookId.value) bookId.value = '';
    else act('close');
    return;
  }
  if (!pending.value || event.key !== 'Tab') return;
  const buttons = [...(panel.value?.querySelectorAll<HTMLElement>('button:not(:disabled), textarea:not(:disabled), summary') ?? [])]
    .filter(el => !el.closest('[inert]') && el.getClientRects().length);
  // In the parent ShadowRoot, document.activeElement is the host or even the helper iframe.
  if (event.shiftKey && event.target === buttons[0]) { event.preventDefault(); buttons.at(-1)?.focus(); }
  else if (!event.shiftKey && event.target === buttons.at(-1)) { event.preventDefault(); buttons[0]?.focus(); }
}
defineExpose({ focusClose: () => close.value?.focus({ preventScroll: true }) });
</script>

<template>
  <section ref="panel" class="tn" role="region" aria-label="天赋树" data-talent-native @keydown="keys">
    <header class="tn-head">
      <svg class="tn-crest" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="M24 44Q15 36 3 36V15L8 16M24 44Q33 36 45 36V15L40 16M24 39Q16 32 8 32V11L15 14M24 39Q32 32 40 32V11L33 14M24 26V39"/>
        <path d="M24 1Q25 12 35 13Q25 14 24 25Q23 14 13 13Q23 12 24 1" fill="currentColor"/>
      </svg>
      <div class="tn-title"><h2>天赋树</h2><small>{{ view.name }} · {{ view.label }}</small></div>
      <div class="tn-wallet">
        <svg viewBox="0 0 20 26" aria-hidden="true"><path fill="#d8a559" d="M10 0 19 12 10 26 1 12Z"/><path fill="#ffe9ab" d="M10 0V12H1ZM10 26V12H19Z"/><path fill="#fff9da" d="M10 6 13 12 10 19 7 12Z"/></svg>
        <span>可用点数</span><b>{{ view.points }}</b> / {{ view.earned }}
      </div>
      <button ref="close" type="button" class="tn-close" aria-label="关闭天赋树" @click="act('close')">
        <svg class="tn-icon" viewBox="0 0 32 32" aria-hidden="true"><path :d="icons.close"/></svg>
      </button>
    </header>
    <!-- Older WebViews treat a literal inert="false" as present. Omit it outside confirmation. -->
    <div class="tn-body" :inert="pending ? true : undefined">
      <div class="tn-atlas">
        <nav class="tn-branches" aria-label="天赋分支">
          <button v-for="(group, i) in groups" :key="i" type="button" :aria-pressed="branch === i"
            :aria-label="group[0]?.branch + '，已点亮 ' + group.filter(n => n.lit).length + ' 项'" @click="selectBranch(i)">
            <svg class="tn-icon" viewBox="0 0 32 32" aria-hidden="true"><path :d="icons[emblems[i]]"/></svg>
            {{ group[0]?.branch }}
            <span class="tn-progress" aria-hidden="true"><i v-for="node in group" :key="node.key" :class="{ 'tn-filled': node.lit }"/></span>
          </button>
        </nav>
        <div class="tn-chart" role="group" aria-label="分支星图">
          <TalentSky :bearing="stars[nodes.indexOf(current)][2]" />
          <div class="tn-map">
            <svg class="tn-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path v-for="link in links" :key="link.node.key" :d="link.d"
                :class="{ 'tn-route': route.includes(link.node), 'tn-live': link.node.lit }"/>
            </svg>
            <button v-for="(node, i) in nodes" :key="node.key" type="button" class="tn-star"
              :style="{ left: stars[i][0] + '%', top: stars[i][1] + '%' }" :data-talent-node="node.key"
              :aria-pressed="current?.key === node.key" :aria-label="node.title + '，' + labels[status(node)] + '，' + node.cost + ' 点'"
              :data-status="status(node)" :class="{ 'tn-traced': route.includes(node) }" @click="select(node.key)">
              <span class="tn-core" aria-hidden="true">
                <svg class="tn-icon" viewBox="0 0 32 32"><path :d="icons[node.icon]"/></svg>
                <svg class="tn-ring" viewBox="-50 -50 100 100" fill="none" stroke="currentColor">
                  <circle r="40"/><circle r="44" stroke-dasharray="1 4.76" stroke-width="2.5"/>
                  <path fill="currentColor" d="M0-49 4-40 0-36-4-40ZM0 49 4 40 0 36-4 40ZM-49 0-40 4-36 0-40-4ZM49 0 40 4 36 0 40-4Z"/>
                </svg>
                <svg v-if="node.lit && node === current" class="tn-flare" viewBox="-50 -50 100 100">
                  <path d="M0-48 2-31 0-26-2-31ZM0 48 2 31 0 26-2 31ZM48 0 31 2 26 0 31-2ZM-48 0-31 2-26 0-31-2ZM27 27 18 21 21 18ZM-27 27-18 21-21 18ZM27-27 18-21 21-18ZM-27-27-18-21-21-18Z"/>
                </svg>
                <i class="tn-badge">
                  <svg v-if="node.lit || status(node) === 'locked' || !node.available" class="tn-icon" viewBox="0 0 32 32"><path :d="icons[node.lit ? 'check' : 'lock']"/></svg>
                  <template v-else>{{ node.cost }}</template>
                </i>
              </span>
              <span class="tn-label">{{ node.title }}</span>
            </button>
          </div>
          <div class="tn-legend" aria-hidden="true"><span>已点亮</span><span>可点亮</span><span>未解锁</span></div>
        </div>
      </div>
      <div ref="inspector" class="tn-inspector">
        <article v-if="current" class="tn-card" :key="current.key">
          <div class="tn-meta">
            <span>{{ current.branch }} · {{ current.cost }} 点</span><strong>{{ labels[status(current)] }}</strong>
          </div>
          <div class="tn-heading">
            <div class="tn-seal" aria-hidden="true">
              <svg class="tn-icon" viewBox="0 0 32 32"><path :d="icons[current.icon]"/></svg>
            </div>
            <h3>{{ current.title }}</h3>
          </div>
          <p class="tn-flavor">{{ current.flavor }}</p>
          <div class="tn-divider" aria-hidden="true">✦</div>
          <p class="tn-effect">{{ current.effect }}</p>
          <p v-if="current.trait">{{ current.trait }}</p>
          <div v-if="current.available && route.length > 1" class="tn-path">
            <span v-if="prerequisite">整条路线还需 {{ remaining }} 点</span>
            <div><template v-for="(step, i) in route" :key="step.key">
              <span v-if="i" aria-hidden="true">›</span>
              <span :class="{ 'tn-done': step.lit }">{{ step.title }}</span>
            </template></div>
          </div>
          <div class="tn-actions">
            <button v-if="current.lit" type="button" :disabled="busy" @click="ask('refund')">退回天赋点</button>
            <button v-else-if="!current.available" type="button" disabled>等待确认专业</button>
            <button v-else-if="prerequisite" type="button" @click="select(prerequisite.key)">查看前置 · {{ prerequisite.title }}</button>
            <button v-else type="button" class="tn-primary" data-talent-learn :disabled="busy || view.points < current.cost"
              @click="act('learn', { key: current.key })">
              <svg class="tn-icon" viewBox="0 0 32 32" aria-hidden="true"><path :d="icons.spark"/></svg>
              {{ view.points >= current.cost ? '点亮天赋' : '天赋点不足' }}
            </button>
            <button v-if="suggestion" type="button" class="tn-primary" :disabled="busy" @click="act('compose', { key: current.key })">
              {{ current.key === 'company' ? '发起同行' : '写入行动' }}
            </button>
          </div>
          <p v-if="current.lit && current.key === 'company' && !suggestion">请先与身边的熟人交谈，每天最多一次。</p>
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
          <button type="button" :disabled="busy || !litCount" @click="ask('reset')">重置已点亮天赋</button>
        </details>
      </div>
    </div>
    <div v-if="pending" class="tn-shade" @click.self="dismiss">
      <aside class="tn-confirm" role="group" aria-label="确认退点">
        <b>{{ pending === 'reset' ? '重置全部已点亮天赋？' : '退回「' + current.title + '」及后续天赋？' }}</b>
        <p>已获得的成长记录与使用冷却会保留。</p>
        <div class="tn-actions">
          <button ref="cancel" type="button" @click="dismiss">取消</button>
          <button type="button" class="tn-primary" :disabled="busy" @click="confirm">确认退回</button>
        </div>
      </aside>
    </div>
  </section>
</template>
