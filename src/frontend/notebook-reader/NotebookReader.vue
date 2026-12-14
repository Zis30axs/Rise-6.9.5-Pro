<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { NotebookPerson, SavedScrapbook, ScrapbookSummary } from '../../runtime/notebook';
import type { BookTheme } from '../../runtime/notebook-scrapbook';
import ScrapbookItemView from '../ScrapbookItemView.vue';
import ReaderGlyph from './ReaderGlyph.vue';
import ReaderLeaf from './ReaderLeaf.vue';
import PaperCurl from './PaperCurl.vue';
import BookFoil from './BookFoil.vue';
import { matchingReadingPages, parseBookDate, readingPages, type ReadingAddress, type ReadingPage, type ReadingSide } from './pages';

const props = defineProps<{
  book: SavedScrapbook; owner: NotebookPerson; people: readonly NotebookPerson[];
  summaries: ReadonlyMap<string,ScrapbookSummary>; active: ReadingSide; theme: BookTheme; worldDate: string;
  canModify: boolean; expanded?: boolean; embedded?: boolean; status?: string; dirty?: boolean;
}>();
const emit = defineEmits<{
  select: [page: ReadingAddress]; owner: [personId: string]; workbench: []; edit: [side: ReadingSide];
  star: [page: ReadingAddress]; annotate: [page: ReadingAddress, text: string]; expand: [];
}>();
const root = ref<HTMLElement>();
const frame = ref<HTMLElement>();
const leaf = ref<HTMLElement>();
const memoEl = ref<HTMLTextAreaElement>();
const memoDialog = ref<HTMLDialogElement>();
const shelfDialog = ref<HTMLDialogElement>();
const itemDialog = ref<HTMLDialogElement>();
const shelfSearch = ref('');
const query = ref('');
const showSearch = ref(false);
const field = ref<HTMLInputElement>();
const stars = ref(false);
const mobileIndex = ref(false);
const compact = ref(false);
const quiet = ref(false);
const filmPlaying = ref(true);
const onDesk = ref(true);
const visible = ref(true);
const coverShut = ref(false);
const lighting = ref(0);
const draftMemo = ref('');
const targetMemo = ref<ReadingAddress>();
const ink = ref(0);
const flash = ref(false);
const soundOn = ref(false);
const animation = ref<{ page: ReadingPage; progress: number; bias: number; direction: number }>();
let frameJob = 0, introJob: ReturnType<typeof setTimeout> | undefined;
let context: AudioContext | undefined, grain: AudioBuffer | undefined;
let win: Window | null = null, doc: Document | null = null;
let media: MediaQueryList | undefined, resize: ResizeObserver | undefined, viewObserver: IntersectionObserver | undefined;
let drag: {id:number; x:number; y:number; started:number; width:number; height:number; bias:number; direction:number} | undefined;
let swallow = 0;
let inputFocus: HTMLElement | undefined;
const monthNames = ['一','二','三','四','五','六','七','八','九','十','十一','十二'];
const wd = ['一','二','三','四','五','六','日'];
const pages = computed(() => readingPages(props.book.spreads));
const ordinal = computed(() => Math.min(pages.value.length-1,Math.max(0,props.book.activeSpreadIndex*2 + (props.active==='right' ? 1 : 0))));
const current = computed(() => pages.value[ordinal.value]);
const firstDate = computed(() => current.value?.date ?? parseBookDate(props.worldDate) ?? pages.value.find(p=>p.date)?.date ?? null);
const monthPages = computed(() => firstDate.value ? pages.value.filter(p=>p.date?.year===firstDate.value?.year&&p.date?.month===firstDate.value?.month) : []);
const monthCells = computed(() => {
  const d = firstDate.value;
  if (!d) return [];
  const start = (new Date(Date.UTC(d.year,d.month-1,1)).getUTCDay()+6)%7;
  const last = new Date(Date.UTC(d.year,d.month,0)).getUTCDate();
  const occupied = monthPages.value.filter(p=>p.title||p.body||p.items.length||p.annotation);
  return Array.from({length:start+last},(_,i)=>{
    const day = i-start+1;
    const matches = day>0 ? occupied.filter(p=>p.date?.day===day) : [];
    return { day, pages: matches, page: matches.find(p=>p.key===current.value?.key) ?? matches[0], sunday: i%7===6 };
  });
});
const result = computed(() => matchingReadingPages(pages.value,query.value,stars.value));
const shelfResults = computed(() => {
  const q = shelfSearch.value.trim().toLocaleLowerCase();
  return !q ? props.people : props.people.filter(p=>p.name.toLocaleLowerCase().includes(q)||p.group.includes(q));
});
// Reader cloth tints are a lower-key version of the chosen workshop binding.
const folioTones: Record<BookTheme['id'], readonly [string,string,string]> = {
  sage:['#46637a','#40576b','#315e78'], indigo:['#535574','#3c435f','#4d527d'],
  dusk:['#47465a','#373645','#53506d'], blossom:['#865765','#634254','#784557'],
};
const accentVars = computed(() => {
  const [cover, edge, accent] = folioTones[props.theme.id];
  return {
    '--nr-cover': cover, '--nr-edge': edge, '--nr-accent': accent,
    '--nr-thread': props.theme.ribbonColor, '--nr-gold': props.theme.metalColor, '--nr-liner':props.theme.linerColor,
  };
});
const signatureIcon = computed(() => props.book.personId);
const address = (p:ReadingPage): ReadingAddress => ({scope:props.book.scope,personId:props.book.personId,spreadId:p.spreadId,index:p.index,side:p.side});
const clamp = (x:number, min=0,max=1) => Math.max(min,Math.min(max,x));
const ease = (x:number) => x*x*(3-2*x);

function stopTurn() {
  if (frameJob) win?.cancelAnimationFrame(frameJob);
  frameJob=0; animation.value=undefined; drag=undefined;
}
function select(page:ReadingPage) {
  emit('select',address(page));
  mobileIndex.value=false;
  ink.value++;
  if (compact.value) resetReaderScroll();
}
function takeTurn(page:ReadingPage,direction:number,bias=.83) {
  if (current.value?.key===page.key) { if(mobileIndex.value)setIndex(false); return; }
  stopTurn();
  if (coverShut.value) {coverShut.value=false; select(page); return;}
  if (quiet.value||mobileIndex.value||!win) {select(page); return;}
  animation.value={page,progress:0,bias,direction};
  settle(true,650);
}
function settle(commit:boolean,speed:number) {
  const task=animation.value;
  if(!task||!win) return;
  if(frameJob) win.cancelAnimationFrame(frameJob);
  if(commit) sound('page');
  const from=task.progress,end=commit?1:0,start=win.performance.now(),window=win;
  const tick=(time:number)=>{
    if (!animation.value) return;
    const t=clamp((time-start)/Math.max(150,speed*(commit?1-from*.61:.56+from)));
    const k=commit?ease(t):1-Math.pow(1-t,3);
    animation.value={...task,progress:from+(end-from)*k};
    if (t<1) frameJob=window.requestAnimationFrame(tick);
    else { stopTurn(); if(commit)select(task.page); }
  };
  frameJob=win.requestAnimationFrame(tick);
}
function navigate(delta:number) {
  if(coverShut.value) {toggleCover(false);return;}
  if(frameJob)return;
  const page=pages.value[ordinal.value+delta];
  if(page) takeTurn(page,delta);
}
function jump(page:ReadingPage) {
  const i=pages.value.findIndex(p=>p.key===page.key);
  if(i>=0) takeTurn(page,i>=ordinal.value?1:-1);
}
function pointerDown(ev:PointerEvent) {
  if (ev.button!==0||coverShut.value||mobileIndex.value||!leaf.value) return;
  if(!ev.isPrimary) {stopTurn(); return;}
  const hit=ev.target as Element | null;
  if(hit?.closest('button:not(.nr-photo),input,textarea,.nr-writing,.nr-postscript')) return;
  stopTurn();
  const r=leaf.value.getBoundingClientRect();
  drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,started:performance.now(),width:r.width,height:r.height,bias:clamp((ev.clientY-r.top)/r.height,.07,.93),direction:0};
}
function pointerMove(ev:PointerEvent) {
  const d=drag;if(!d||d.id!==ev.pointerId)return;
  const dx=ev.clientX-d.x,dy=ev.clientY-d.y;
  if(!d.direction) {
    if(Math.hypot(dx,dy)<8)return;
    if(Math.abs(dx)<Math.abs(dy)*1.22){drag=undefined;return;}
    d.direction=dx<0?1:-1;
    const page=pages.value[ordinal.value+d.direction];
    if(page&&!quiet.value) animation.value={page,progress:0,bias:d.bias,direction:d.direction};
    const element=ev.currentTarget as HTMLElement;
    try {element.setPointerCapture(ev.pointerId);}catch{/* synthetic pointer */}
  }
  if(animation.value) animation.value={
    ...animation.value,progress:clamp(-d.direction*dx/(d.width*1.48),.005,.92),
    bias:clamp((d.bias<.5?Math.min(.29,d.bias):Math.max(.71,d.bias))+dy/d.height*.74,.03,.97),
  };
}
function pointerEnd(ev:PointerEvent,cancelled=false) {
  const d=drag;if(!d||d.id!==ev.pointerId)return;
  drag=undefined;if(!d.direction)return;
  swallow=performance.now()+300;
  const distance=-d.direction*(ev.clientX-d.x);
  const commit=!cancelled&&(distance>d.width*.19 || distance>48&&performance.now()-d.started<320);
  if(animation.value)settle(commit,360);
  else if(commit)navigate(d.direction);
}
function preventClick(ev:MouseEvent) {
  if(ev.detail && performance.now()<swallow){ev.stopImmediatePropagation();ev.preventDefault();}
}
function resetReaderScroll() {
  // The docked reader scrolls inside Me's page; the detached one uses the window content.
  void nextTick(() => {
    const scroller=frame.value?.closest<HTMLElement>('.me-page,.window-content');
    if (scroller && scroller.scrollTop>0) scroller.scrollTop=0;
  });
}
function setIndex(show:boolean) {
  stopTurn(); mobileIndex.value=show; resetReaderScroll(); if(show)sound('lift');
}
function toggleSearch() {
  showSearch.value=!showSearch.value;
  if(showSearch.value) void nextTick(()=>field.value?.focus()); else query.value='';
}
function toggleCover(shut=!coverShut.value) {
  stopTurn(); coverShut.value=shut; mobileIndex.value=false; sound('cover'); if(!shut)ink.value++;
}
function revealIntro() {
  clearTimeout(introJob);
  if(quiet.value){coverShut.value=false;return;}
  coverShut.value=true;
  introJob=setTimeout(()=>{coverShut.value=false;ink.value++;},420);
}
function openDialog(dialog: HTMLDialogElement | undefined) {
  stopTurn(); if(!dialog||dialog.open)return;
  const active = root.value?.getRootNode() as ShadowRoot | Document | undefined;
  inputFocus = active?.activeElement as HTMLElement | undefined;
  dialog.showModal();
}
function closeDialog(dialog:HTMLDialogElement|undefined) {
  dialog?.close();void nextTick(()=>inputFocus?.isConnected&&inputFocus.focus({preventScroll:true}));
}
function dismissBackdrop(ev:MouseEvent,dialog:HTMLDialogElement|undefined) {
  if(!dialog||ev.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)closeDialog(dialog);
}
function editMemo() {
  if(!current.value||!props.canModify)return;
  targetMemo.value=address(current.value);draftMemo.value=current.value.annotation;
  openDialog(memoDialog.value);void nextTick(()=>memoEl.value?.focus());
}
function postMemo() {
  if(!targetMemo.value)return;
  const note=draftMemo.value.trim().slice(0,120);
  emit('annotate',targetMemo.value,note);
  closeDialog(memoDialog.value);targetMemo.value=undefined;
  flash.value=true; win?.setTimeout(()=>{flash.value=false;},600); sound(note?'stamp':'lift');
}
function choose(person:string) {
  closeDialog(shelfDialog.value);
  if(person!==props.book.personId){stopTurn();sound('cover');emit('owner',person);}
}
async function toggleSound() {
  if(soundOn.value){soundOn.value=false;await context?.suspend().catch(()=>{});return;}
  if(!win)return;
  try {
    const supports = win as Window & {AudioContext?:typeof AudioContext;webkitAudioContext?:typeof AudioContext};
    const Audio=supports.AudioContext||supports.webkitAudioContext;if(!Audio)return;
    if(!context){
      context=new Audio();
      grain=context.createBuffer(1,Math.ceil(context.sampleRate*.6),context.sampleRate);
      const data=grain.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1);
    }
    await context.resume();soundOn.value=true;sound('lift');
  }catch{soundOn.value=false;}
}
function sound(kind:'page'|'cover'|'lift'|'stamp'|'star'|'signature') {
  if(!soundOn.value||!context||!grain||context.state!=='running'||!visible.value)return;
  const ctx=context,n=ctx.currentTime;
  const t=kind==='page'?.44:kind==='cover'?.53:kind==='stamp'?.16:.26;
  const gain=ctx.createGain();gain.gain.setValueAtTime(.0001,n);
  gain.gain.exponentialRampToValueAtTime(kind==='stamp'?.17:.092,n+.026);
  gain.gain.exponentialRampToValueAtTime(.0001,n+t);
  gain.connect(ctx.destination);
  if(kind==='star'||kind==='signature'){
    const oscillator=ctx.createOscillator();oscillator.frequency.value=kind==='star'?880:659;
    oscillator.connect(gain);oscillator.start();oscillator.stop(n+t);
  }else{
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();source.buffer=grain;filter.type='bandpass';
    filter.frequency.setValueAtTime(kind==='page'?3400:1800,n);filter.frequency.exponentialRampToValueAtTime(720,n+t);
    source.connect(filter);filter.connect(gain);source.start();source.stop(n+t);
  }
}
function key(ev:KeyboardEvent) {
  if(ev.defaultPrevented||ev.altKey||ev.ctrlKey||ev.metaKey||ev.isComposing||!current.value)return;
  const target=ev.target as HTMLElement;
  if(target.closest('input,textarea,select,dialog'))return;
  if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();navigate(ev.key==='ArrowRight'?1:-1);}
  if(ev.key==='Escape'&&mobileIndex.value){ev.stopPropagation();setIndex(false);}
}
function motionPreference() {quiet.value=media?.matches===true;if(quiet.value)stopTurn();}
function visibility() {visible.value=doc?.visibilityState!=='hidden';}
onMounted(()=>{
  doc=root.value?.ownerDocument??null;win=doc?.defaultView??null;
  media=win?.matchMedia?.('(prefers-reduced-motion: reduce)');motionPreference();media?.addEventListener?.('change',motionPreference);
  doc?.addEventListener('visibilitychange',visibility);
  if(root.value&&typeof ResizeObserver!=='undefined'){resize=new ResizeObserver(entries=>{compact.value=entries[0].contentRect.width<620;});resize.observe(root.value);}
  if(root.value&&typeof IntersectionObserver!=='undefined'){viewObserver=new IntersectionObserver(([entry])=>{onDesk.value=entry.isIntersecting;});viewObserver.observe(root.value);}
  revealIntro();
});
watch(()=>props.book.scope+'\0'+props.book.personId,()=>{
  stopTurn();query.value='';stars.value=false;showSearch.value=false;mobileIndex.value=false;
  for(const d of [memoDialog.value,shelfDialog.value,itemDialog.value])d?.close();
  revealIntro();
});
watch(compact, narrow=>{ if(!narrow)mobileIndex.value=false;stopTurn(); });
onBeforeUnmount(()=>{
  stopTurn();clearTimeout(introJob);resize?.disconnect();viewObserver?.disconnect();
  doc?.removeEventListener('visibilitychange',visibility);media?.removeEventListener?.('change',motionPreference);void context?.close();
});
</script>

<template>
  <section ref="root" class="nr-shell" :class="{ 'is-compact':compact }" :style="accentVars" @keydown="key">
    <div class="nr-desk" :data-light="lighting">
      <header class="nr-top">
        <div class="nr-top-brand">
          <button type="button" class="nr-title" :aria-expanded="!coverShut" :aria-label="coverShut ? '翻开手账' : '合上手账'" @click="toggleCover()"><ReaderGlyph name="book" /><strong>手账本</strong></button>
          <span class="nr-collection">随身</span>
        </div>
        <div class="nr-top-actions">
          <button type="button" class="nr-round nr-sound" :aria-label="soundOn ? '关闭纸张音效' : '开启纸张音效'" :aria-pressed="soundOn" @click="toggleSound"><ReaderGlyph :name="soundOn?'sound':'mute'" /></button>
          <button type="button" class="nr-round nr-light" aria-label="切换手账灯光" title="切换手账灯光" @click="lighting=(lighting+1)%3"><ReaderGlyph :name="lighting===2?'spark':'sun'" /></button>
          <button type="button" class="nr-round nr-expand" :aria-label="expanded?'还原手账窗口':'宽屏展开手账'" data-notebook-expand @click="emit('expand')"><ReaderGlyph :name="expanded?'min':'maxim'" /></button>
          <button type="button" class="nr-owner" aria-haspopup="dialog" aria-label="换一本手账" @click="shelfSearch='';openDialog(shelfDialog)">
            <span class="nr-flower"><ReaderGlyph :name="signatureIcon" /></span><b>{{ owner.name }}</b><ReaderGlyph name="down" />
          </button>
        </div>
      </header>
      <main v-if="current" ref="frame" class="nr-book" :class="{ 'is-cover': coverShut, 'is-index': mobileIndex, 'is-curling':animation, 'is-reduced':quiet }">
        <aside class="nr-page nr-catalog" aria-label="手账目录" :inert="coverShut">
          <div class="nr-month-head">
            <span v-if="firstDate"><strong>{{ monthNames[firstDate.month-1] }}月</strong><i>{{ firstDate.year }}</i></span>
            <strong v-else>手账目录</strong>
            <svg class="nr-sprig" viewBox="0 0 90 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round">
              <path d="M4 34Q26 35 45 23T84 9M37 28Q24 26 19 15M55 18Q50 11 50 6M47 23Q61 28 73 27M63 14Q61 7 68 3"/>
              <path fill="currentColor" fill-opacity=".14" d="M19 15Q11 13 11 5Q22 8 19 15M32 26Q22 15 41 8Q41 18 32 26M24 33Q17 28 7 21Q22 20 24 33M49 6Q53 -1 58 1Q57 9 49 6M44 24Q53 9 48 9Q42 9 44 24M58 25Q66 16 73 22Q70 25 58 25M37 28Q41 35 29 41Q27 35 37 28M72 27Q84 20 87 26Q84 31 72 27M48 23Q60 22 61 38Q52 38 48 23M73 11Q78 1 88 5Q88 11 73 11"/>
            </svg>
            <button type="button" class="nr-mobile nr-index-btn" @click="setIndex(false)">回到书页<ReaderGlyph name="next" /></button>
          </div>
          <div v-if="monthCells.length" class="nr-month">
            <small v-for="week in wd" :key="week">{{ week }}</small>
            <template v-for="(cell,i) in monthCells" :key="i">
              <i v-if="cell.day<=0" />
              <button v-else-if="cell.page" type="button" :aria-current="cell.page.key===current.key?'date':undefined" :class="{marked:cell.pages.some(p=>p.starred)}"
                :aria-label="`${firstDate?.month}月${cell.day}日，${cell.pages.length}页`" @click="jump(cell.page)">{{ cell.day }}</button>
              <span v-else :class="{ sunday:cell.sunday }">{{ cell.day }}</span>
            </template>
          </div>
          <div class="nr-index-head">
            <h3>{{ stars ? '收藏的页' : query ? '搜索结果' : '书页目录' }}</h3>
            <span>
              <button type="button" class="nr-round" aria-label="只看收藏" :aria-pressed="stars" @click="stars=!stars"><ReaderGlyph name="star" /></button>
              <button type="button" class="nr-round" aria-label="搜索手账" :aria-pressed="showSearch" @click="toggleSearch"><ReaderGlyph name="search" /></button>
            </span>
          </div>
          <input v-if="showSearch" ref="field" v-model="query" type="search" class="nr-search" placeholder="搜索标题、正文、旁注或夹页" aria-label="搜索这本手账" />
          <nav class="nr-results" aria-label="书页目录">
            <button v-for="p in result" :key="p.key" type="button" :aria-current="p.key===current.key?'page':undefined" @click="jump(p)">
              <time :datetime="p.date?.iso">{{ p.date ? `${p.date.month}.${p.date.day}` : `${p.index+1}·${p.side==='left'?'左':'右'}` }}</time>
              <b>{{ p.title || (p.body ? '无题手记' : p.items.length ? '夹页' : '空白页') }}</b>
              <ReaderGlyph v-if="p.annotation" name="pen" /><ReaderGlyph v-if="p.starred" name="star" /><ReaderGlyph name="next" />
            </button>
            <p v-if="!result.length">{{ stars ? '还没有收藏的页。' : '没有找到匹配的书页。' }}</p>
          </nav>
          <div class="nr-index-foot"><ReaderGlyph name="book" />{{ owner.name }}的手账 · {{ pages.length }} 页</div>
        </aside>
        <article ref="leaf" class="nr-page nr-leaf" aria-label="当前手账页" :inert="coverShut"
          @pointerdown="pointerDown" @pointermove="pointerMove" @pointerup="pointerEnd($event)" @pointercancel="pointerEnd($event,true)" @lostpointercapture="pointerEnd($event,true)" @click.capture="preventClick">
          <ReaderLeaf :key="ink" :page="current" :name="owner.name" :owner="book.personId" :ordinal="ordinal" :total="pages.length"
            :can-modify="canModify" :can-prev="ordinal>0" :can-next="ordinal<pages.length-1"
            :playing="filmPlaying && onDesk && visible && !animation && !coverShut" :quiet="quiet"
            :class="{ 'ink-reveal':ink>0, 'nr-note-just-set':flash }"
            @turn="navigate" @list="setIndex(true)" @star="emit('star',address(current));sound(current.starred?'lift':'star')" @annotate="editMemo"
            @artifacts="openDialog(itemDialog)" @signature="sound('signature')" @toggle-film="filmPlaying=!filmPlaying" @sound="sound('lift')" />
          <PaperCurl v-if="animation" :progress="animation.progress" :bias="animation.bias" :direction="animation.direction">
            <ReaderLeaf :page="animation.page" :name="owner.name" :owner="book.personId" :ordinal="animation.page.index * 2 + (animation.page.side==='right' ? 1 : 0)" :total="pages.length" :quiet="true" float />
          </PaperCurl>
        </article>
        <div class="nr-coil" aria-hidden="true"><i v-for="n in 16" :key="n" /></div>
        <div class="nr-cover-mount" :class="{ 'is-shut': coverShut }">
          <div class="nr-cover-board">
            <div class="nr-cover-ends" aria-hidden="true" />
            <button type="button" class="nr-cover" :data-cover-style="book.coverStyle" :tabindex="coverShut?0:-1" :inert="!coverShut" aria-label="翻开封面" @click="toggleCover(false)">
              <span class="nr-cover-gilt"><small>未　读　之　城</small><strong>{{ book.coverTitle }}</strong><em v-if="book.coverSub">{{ book.coverSub }}</em>
                <BookFoil /><span>{{ owner.name }}<ReaderGlyph :name="signatureIcon" /></span><i>轻触翻开</i>
              </span><span class="nr-elastic" />
            </button>
          </div>
        </div>
      </main>
      <div class="nr-workbench">
        <span role="status" :class="{ dirty }">{{ status }}</span>
        <div>
          <button v-if="current && canModify" type="button" data-notebook-write @click="emit('edit',current.side)"><ReaderGlyph name="pen" />编辑本页</button>
          <button type="button" data-notebook-workbench @click="emit('workbench')"><ReaderGlyph name="book" />手账工坊</button>
        </div>
      </div>
    </div>

    <dialog ref="shelfDialog" class="nr-dialog nr-shelf-dialog" data-shell-native-dialog aria-label="谁的手账" @click="dismissBackdrop($event,shelfDialog)">
      <div class="nr-dialog-head"><h3>谁的手账？</h3><button type="button" class="nr-round" aria-label="关闭" @click="closeDialog(shelfDialog)"><ReaderGlyph name="close" /></button></div>
      <input v-model="shelfSearch" type="search" class="nr-search" placeholder="搜索人物…" aria-label="查找人物手账" data-notebook-search>
      <nav class="nr-people" aria-label="人物手账列表">
        <button v-for="(person,j) in shelfResults" :key="person.id" type="button" :style="{'--j':Math.min(4,j)}" :data-notebook-person="person.id" @click="choose(person.id)">
          <span class="nr-flower"><ReaderGlyph :name="person.id" /></span><b>{{ person.name }}</b><small>{{ summaries.get(person.id)?.filledPages ? summaries.get(person.id)?.filledPages+' 页' : person.group }}</small><ReaderGlyph v-if="person.id===book.personId" name="check" />
        </button>
        <p v-if="!shelfResults.length">没有找到这个人。</p>
      </nav>
    </dialog>

    <dialog ref="memoDialog" class="nr-dialog nr-memo-dialog" data-shell-native-dialog aria-label="写在页边" @click="dismissBackdrop($event,memoDialog)">
      <div class="nr-dialog-head"><h3>写在页边</h3><button type="button" class="nr-round" aria-label="取消" @click="closeDialog(memoDialog)"><ReaderGlyph name="close" /></button></div>
      <p>{{ owner.name }}<template v-if="current?.content.date"> · {{ current.content.date }}</template></p>
      <textarea ref="memoEl" v-model="draftMemo" rows="4" maxlength="120" placeholder="给这一天留句话。" aria-label="本页旁注" />
      <div class="nr-memo-foot"><small>{{ draftMemo.length }} / 120</small><button type="button" class="nr-save" :disabled="!draftMemo.trim()&&!current?.annotation" @click="postMemo">{{ draftMemo.trim() ? '贴在这页' : '移除旁注' }}</button></div>
    </dialog>

    <dialog ref="itemDialog" class="nr-dialog nr-item-dialog" data-shell-native-dialog aria-label="书中的夹页" @click="dismissBackdrop($event,itemDialog)">
      <div class="nr-dialog-head"><h3>书中的夹页</h3><button type="button" class="nr-round" aria-label="关闭" @click="closeDialog(itemDialog)"><ReaderGlyph name="close" /></button></div>
      <div class="nr-artifact-list"><div v-for="(item,j) in current?.items" :key="item.id" class="nr-item-slip" :style="{ '--j':Math.min(j,6) }"><ScrapbookItemView :item="item" /></div></div>
    </dialog>
  </section>
</template>
