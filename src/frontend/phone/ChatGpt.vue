<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { CHATGPT_QUESTION_LIMIT, type ChatGptCommand, type ChatGptExchange, type ChatGptHistory } from '../../runtime/chatgpt-client';
import { errorMessage } from '../error-message';
import openAiMark from '../../../assets/openai-mark.svg?inline';
import Glyph from './Glyph.vue';

type Entry = Pick<ChatGptExchange, 'question' | 'answer'> & Partial<Pick<ChatGptExchange, 'link'>>;
const props = defineProps<{
  archive?: ChatGptHistory;
  preview?: readonly Entry[];
  manage?: (command: ChatGptCommand, revision: number) => void | Promise<void>;
  revision?: number;
  busy?: boolean;
}>();
const emit = defineEmits<{ open: [page: NonNullable<ChatGptExchange['link']>] }>();
const draft = ref(''), saving = ref(false), error = ref(''), log = ref<HTMLElement>();
const listOpen = ref(false), inspectedId = ref<string | null>(null);
const pending = ref<{id: string | null; title: string; revision: number} | null>(null);
const threads = computed(() => props.archive?.threads ?? []);
const activeId = computed(() => props.archive?.activeId ?? null);
const shown = computed(() => {
  if (props.manage) return threads.value.find(t => t.id === activeId.value);
  return threads.value.find(t => t.id === inspectedId.value) ?? threads.value.find(t => t.id === activeId.value) ?? threads.value[0];
});
const history = computed<readonly Entry[]>(() => shown.value?.turns ?? props.preview ?? []);
const disabled = computed(() => saving.value || !!props.busy);
const starters = ['我的卡里还有多少钱？', '今天有什么安排？', '出门要带伞吗？'];
const client = ref<HTMLElement>();
const streamedText = ref<string>();
let submitted: { question: string; threadId: string | null } | undefined;
function latest() {
  void nextTick(() => { if (log.value) log.value.scrollTop = log.value.scrollHeight; });
}
onMounted(latest);
watch([() => shown.value?.id, () => history.value.length, listOpen], latest);
watch([history, listOpen], ([entries, browsing], _, onCleanup) => {
  const request = submitted;
  submitted = undefined;
  const reply = entries.at(-1);
  if (browsing || !request || !reply || reply.question !== request.question) return;
  if (request.threadId !== null && shown.value?.id !== request.threadId) return;
  const win = client.value?.ownerDocument.defaultView;
  if (!win?.requestAnimationFrame || win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const characters = Array.from(reply.answer);
  const started = win.performance.now();
  streamedText.value = '';
  const reveal = (now: number) => {
    const length = Math.min(characters.length, 1 + Math.floor(Math.max(0, now - started) / 22));
    const pane = log.value;
    const atBottom = pane && pane.scrollHeight - pane.clientHeight - pane.scrollTop < 24;
    streamedText.value = length < characters.length ? characters.slice(0, length).join('') : undefined;
    if (atBottom) latest();
    if (length < characters.length) frame = win.requestAnimationFrame(reveal);
  };
  let frame = win.requestAnimationFrame(reveal);
  onCleanup(() => {
    win.cancelAnimationFrame(frame);
    streamedText.value = undefined;
  });
});
async function commit(command: ChatGptCommand, revision = props.revision ?? 0) {
  if (disabled.value || !props.manage) return false;
  saving.value = true;
  error.value = '';
  try {
    await props.manage(command, revision);
    return true;
  } catch (cause) {
    error.value = errorMessage(cause);
    return false;
  } finally {
    saving.value = false;
  }
}
async function send(input: string) {
  const question = input.trim();
  if (!question || disabled.value || !props.manage) return;
  const threadId = activeId.value;
  submitted = { question, threadId };
  if (await commit({type:'chatgpt_ask', question, threadId})) {
    draft.value = '';
    latest();
  } else submitted = undefined;
}
async function select(id: string | null) {
  if (props.manage) {
    if (id !== activeId.value) {
      if (!await commit({type:'chatgpt_select', id})) return;
      draft.value = '';
    } else if (id === null) draft.value = '';
  } else inspectedId.value = id;
  listOpen.value = false;
  error.value = '';
}
watch(activeId, () => { draft.value = ''; });
function confirmDelete(id: string | null, title = '') {
  pending.value = {id, title, revision:props.revision ?? 0};
  error.value = '';
}
async function remove() {
  const target = pending.value;
  if (!target) return;
  const command: ChatGptCommand = target.id === null ? {type:'chatgpt_clear'} : {type:'chatgpt_delete', id:target.id};
  const done = await commit(command, target.revision);
  pending.value = null;
  if (done && !threads.value.length) { draft.value = ''; listOpen.value = false; }
}
function back() {
  if (saving.value) return true;
  if (pending.value) { pending.value = null; error.value = ''; return true; }
  if (listOpen.value) { listOpen.value = false; error.value = ''; return true; }
  return false;
}
defineExpose({back});
function enter(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  void send(draft.value);
}
</script>
<template>
  <section ref="client" class="gpt-client" aria-label="ChatGPT">
    <div v-if="pending" class="gpt-confirm" role="alertdialog" :aria-label="pending.id === null ? '清空全部对话' : '删除对话'">
      <h2>{{ pending.id === null ? '清空全部对话？' : '删除这段对话？' }}</h2>
      <p>{{ pending.id === null ? '这部手机保存的全部 ChatGPT 对话都会被删除。' : '「' + pending.title + '」里的全部消息都会被删除。' }}</p>
      <div><button :disabled="saving" @click="back">取消</button><button class="gpt-danger" :disabled="disabled" @click="remove">确认删除</button></div>
    </div>
    <template v-else>
      <nav v-if="manage || threads.length" class="gpt-tools" aria-label="对话操作">
        <button v-if="listOpen" @click="back"><Glyph name="back"/>返回对话</button>
        <button v-else @click="listOpen=true;error=''"><Glyph name="clock"/>历史对话</button>
        <button v-if="manage" :disabled="disabled" @click="select(null)"><Glyph name="plus"/>新对话</button>
      </nav>
      <section v-if="listOpen" class="gpt-history" aria-label="历史对话">
        <p v-if="!threads.length" class="hs-empty">还没有保存的对话。</p>
        <div v-for="thread in threads" :key="thread.id" class="gpt-history-row">
          <button class="gpt-thread" :aria-current="shown?.id === thread.id ? 'true' : undefined" :disabled="disabled" @click="select(thread.id)">
            <b>{{ thread.title }}</b><small>{{ thread.turns.at(-1)?.answer }}</small>
          </button>
          <button v-if="manage" class="gpt-drop" :aria-label="'删除对话：'+thread.title" :disabled="disabled" @click="confirmDelete(thread.id,thread.title)">删除</button>
        </div>
        <button v-if="manage && threads.length" class="gpt-drop gpt-clear" :disabled="disabled" @click="confirmDelete(null)">清空全部对话</button>
      </section>
      <template v-else>
        <div v-if="!history.length" class="gpt-welcome">
          <div class="gpt-mark"><img :src="openAiMark" alt=""></div>
          <h2>{{ manage ? '有什么可以帮忙的？' : '还没有对话' }}</h2>
          <div v-if="manage" class="gpt-starters">
            <button v-for="q in starters" :key="q" :disabled="disabled" @click="send(q)">{{ q }}<Glyph name="next"/></button>
          </div>
        </div>
        <div v-else ref="log" class="gpt-log" role="log" aria-label="ChatGPT 对话" :aria-busy="streamedText !== undefined">
          <article v-for="(entry, index) in history" :key="index">
            <p class="gpt-question">{{ entry.question }}</p>
            <div class="gpt-answer"><span class="gpt-by"><img :src="openAiMark" alt="">ChatGPT</span>
              <p v-if="index === history.length - 1 && streamedText !== undefined" class="gpt-streaming">{{ streamedText }}</p>
              <template v-else>
                <p>{{ entry.answer }}</p>
                <button v-if="manage && entry.link" class="gpt-link" @click="emit('open',entry.link)">{{ entry.link === 'appie' ? '打开 Appie Pay' : '打开日历' }}<Glyph name="next"/></button>
              </template>
            </div>
          </article>
        </div>
        <form v-if="manage" class="gpt-compose" @submit.prevent="send(draft)">
          <input v-model="draft" type="text" aria-label="给 ChatGPT 发消息" placeholder="给 ChatGPT 发消息" enterkeyhint="send" autocomplete="off"
            :maxlength="CHATGPT_QUESTION_LIMIT" :readonly="saving" @keydown.enter="enter">
          <button type="submit" aria-label="发送" :disabled="disabled || !draft.trim()"><Glyph name="send"/></button>
        </form>
      </template>
    </template>
    <p v-if="error" class="gpt-error" role="alert">{{ error }}</p>
  </section>
</template>
