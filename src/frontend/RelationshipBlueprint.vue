<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { affinityTier } from '../runtime/affinity-tiers';
import { isProtagonistId } from '../runtime/dual-protagonists';
import { affinityColor, type RelationshipNetwork } from './relationship-network';
import { resolveLocationName } from './identity-card';
import { drawCyanotype } from './relationship-blueprint-art';
import { atlasChart, atlasPageFor, atlasPlates, personalPlateId, type AtlasStar } from './relationship-constellations';
import MapCharacterAvatar from './MapCharacterAvatar.vue';

const props = defineProps<{ network: RelationshipNetwork; center: string }>();
const emit = defineEmits<{ profile: [id: string] }>();
const plateId = ref('');
const selection = ref('');
const page = ref(0);
const angle = ref(0);
const dial = ref(0);
const dragging = ref(false);
const album = ref(false);
const fresh = ref(new Set<string>());
const pluck = ref('');
const soundError = ref(false);
const listening = ref(false);
const canvas = ref<HTMLCanvasElement>();
const plates = computed(() => atlasPlates(props.network));
const mainTabs = computed(() => plates.value.slice(0, 4));
const otherTabs = computed(() => plates.value.slice(4));
const plate = computed(() => plates.value.find(item => item.id === plateId.value) ?? plates.value[0]);
const chart = computed(() => atlasChart(props.network, plate.value, page.value));
const selected = computed(() => chart.value.stars.find(star => star.lit && star.id === selection.value)
  ?? chart.value.stars.find(star => star.lit));
const selectedCard = computed(() => selected.value && props.network.people.get(selected.value.id));
const detail = computed(() => selected.value && props.network.atlas.known.get(selected.value.id));
const sisterPlates = computed(() => selected.value
  ? plates.value.filter(item => item.id !== plate.value.id && item.roles.has(selected.value!.id)) : []);
const knownCount = computed(() => plate.value.ids.filter(id => props.network.atlas.known.has(id)).length);
const archive = computed(() => [...props.network.atlas.known]
  .flatMap(([id, info]) => {
    const card = props.network.people.get(id);
    return card ? [{ card, info }] : [];
  }).sort((a, b) => (b.info.firstMeeting?.at ?? -1) - (a.info.firstMeeting?.at ?? -1)));
const selectedRole = computed(() => selected.value && (plate.value.roles.get(selected.value.id) || detail.value?.label || selectedCard.value?.gradeOrTitle));
const signed = (deg: number) => ((deg % 360) + 540) % 360 - 180;
const number = (count: number) => String(count).padStart(2, '0');

function selectPlate(id: string, person = selected.value?.id) {
  const next = plates.value.find(item => item.id === id);
  if (!next) return;
  stopSound();
  if (plateId.value !== id) angle.value = 0;
  plateId.value = id;
  const present = person && next.ids.includes(person) && props.network.atlas.known.has(person) ? person : '';
  selection.value = present;
  page.value = present ? atlasPageFor(next, present) : 0;
}
function openStar(id: string) {
  if (!props.network.atlas.known.has(id)) return;
  const target = plates.value.find(item => item.roles.has(id));
  selectPlate(target?.id ?? personalPlateId, id);
  album.value = false;
}
function choose(star: AtlasStar) {
  if (!star.lit) return;
  stopSound();
  selection.value = star.id;
}
function turnPage(step: number) {
  stopSound();
  page.value = Math.max(0, Math.min(chart.value.page + step, chart.value.pages - 1));
  selection.value = '';
}
watch(() => [props.network.viewer, props.network.atlas.known] as const, ([viewer, current], [oldViewer, old]) => {
  if (viewer !== oldViewer) return;
  const arrived = [...current.keys()].filter(id => !old.has(id));
  if (!arrived.length) return;
  fresh.value = new Set(arrived);
  // The viewer can keep reading their current plate; the newest true encounter goes to the album.
}, { flush: 'post' });
watch([() => plate.value.motif, canvas], ([motif, drawing]) => {
  if (!drawing || typeof CanvasRenderingContext2D === 'undefined') return;
  const context = drawing.getContext('2d');
  if (context) drawCyanotype(context, motif);
}, { flush: 'post' });
watch([selected, angle], ([star, rotation]) => {
  const target = star ? Math.atan2(star.x - 50, 50 - star.y) * 180 / Math.PI + rotation : rotation;
  dial.value += signed(target - dial.value);
}, { immediate: true });

const labelAbove = (star: AtlasStar) => {
  const radians = angle.value * Math.PI / 180;
  return (star.x - 50) * Math.sin(radians) + (star.y - 50) * Math.cos(radians) > 7;
};
let drag: { id: number; start: number } | undefined;
const bearing = (event: PointerEvent, target: HTMLElement) => {
  const rect = target.getBoundingClientRect();
  return Math.atan2(event.clientY - rect.top - rect.height / 2, event.clientX - rect.left - rect.width / 2) * 180 / Math.PI;
};
function startDrag(event: PointerEvent) {
  if (event.button !== 0 || drag || (event.target as Element).closest('button')) return;
  const target = event.currentTarget as HTMLElement;
  drag = { id: event.pointerId, start: bearing(event, target) };
  dragging.value = true;
  target.setPointerCapture?.(event.pointerId);
}
function moveDrag(event: PointerEvent) {
  if (!drag || drag.id !== event.pointerId) return;
  const heading = bearing(event, event.currentTarget as HTMLElement);
  angle.value += signed(heading - drag.start);
  drag.start = heading;
}
function finishDrag(event: PointerEvent) {
  if (!drag || drag.id !== event.pointerId) return;
  drag = undefined;
  dragging.value = false;
  if (event.type !== 'pointercancel') angle.value = Math.round(angle.value / 15) * 15;
}
function turnKey(event: KeyboardEvent) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home') return;
  event.preventDefault();
  angle.value = event.key === 'Home' ? angle.value - signed(angle.value) : angle.value + (event.key === 'ArrowRight' ? 15 : -15);
}
let audio: AudioContext | undefined;
let oscillators: OscillatorNode[] = [];
let timers: ReturnType<typeof setTimeout>[] = [];
function stopSound() {
  timers.forEach(timer => clearTimeout(timer));
  oscillators.forEach(node => { try { node.stop(); } catch { /* An oscillator may have ended. */ } });
  oscillators = []; timers = []; pluck.value = ''; listening.value = false;
}
let soundRequest = 0;
async function playScore() {
  const request = ++soundRequest;
  if (listening.value) { stopSound(); return; }
  soundError.value = false;
  const stars = chart.value.stars.filter(star => star.lit);
  if (!stars.length) return;
  try {
    const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Audio) { soundError.value = true; return; }
    const context = audio ??= new Audio();
    listening.value = true;
    if (context.state === 'suspended') await context.resume();
    if (soundRequest !== request || !listening.value || context.state === 'closed') return;
    const start = context.currentTime + .04;
    const fullOrder = chart.value.stars;
    stars.forEach(star => {
      const slot = fullOrder.indexOf(star);
      const at = start + slot * .34;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.frequency.value = star.note;
      oscillator.connect(envelope).connect(context.destination);
      envelope.gain.setValueAtTime(.0001, at);
      envelope.gain.exponentialRampToValueAtTime(.11, at + .024);
      envelope.gain.exponentialRampToValueAtTime(.0001, at + .92);
      oscillator.start(at); oscillator.stop(at + .96);
      oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
      oscillators.push(oscillator);
      timers.push(setTimeout(() => { pluck.value = star.id; }, 40 + slot * 340));
    });
    timers.push(setTimeout(stopSound, fullOrder.length * 340 + 980));
  } catch {
    if (request === soundRequest) { stopSound(); soundError.value = true; }
  }
}
watch([() => props.network.viewer, () => props.center], ([viewer, center], old) => {
  if (old?.[0] !== viewer) { fresh.value = new Set(); album.value = false; angle.value = 0; }
  const id = props.network.canonical(center);
  const recognized = props.network.atlas.known.has(id);
  const home = recognized && (plate.value.ids.includes(id) ? plate.value : plates.value.find(item => item.roles.has(id)));
  if (!old?.[0] || old[0] !== viewer || recognized) selectPlate(home ? home.id : personalPlateId, id);
}, { immediate: true });
onBeforeUnmount(() => {
  ++soundRequest; stopSound();
  if (audio && audio.state !== 'closed') void audio.close().catch(() => {});
});
</script>

<template>
  <section class="atlas-book" aria-label="蓝晒星谱">
    <header class="atlas-header">
      <svg class="atlas-mark" viewBox="0 0 50 50" fill="none" stroke="currentColor" stroke-width="1.15" aria-hidden="true">
        <circle cx="25" cy="25" r="20"/><circle cx="25" cy="25" r="16.5"/>
        <path d="M25 0L28 22L50 25L28 28L25 50L22 28L0 25L22 22Z" fill="#f6f0df"/>
        <path d="M25 2V25L28 22ZM25 48V25L22 28ZM2 25H25L22 22ZM48 25H25L28 28Z" fill="currentColor"/>
        <path d="M11 11L20 20M30 30L39 39M11 39L20 30M30 20L39 11"/><circle cx="25" cy="25" r="3" stroke="#ac3e2a" fill="#ac3e2a"/>
      </svg>
      <div class="atlas-heading"><h2>蓝晒星谱</h2><p>{{ network.people.get(network.viewer)?.name }} · 关系星图</p></div>
      <slot name="search" />
      <button class="atlas-counter" type="button" aria-label="相遇底片" :aria-expanded="album" @click="album = !album; stopSound()">
        <strong>{{ number(archive.length) }}</strong><small>已显影</small>
      </button>
    </header>
    <slot name="directory" />
    <div v-if="album" class="atlas-album">
      <div class="atlas-toolbar"><strong>相遇底片</strong><button type="button" @click="album=false">收起</button></div>
      <button v-for="{ card, info } in archive" :key="card.id" class="atlas-entry" type="button" @click="openStar(card.id)">
        <span>{{ card.name }} <small v-if="fresh.has(card.id)">新入卷</small></span>
        <small>{{ info.firstMeeting ? resolveLocationName(info.firstMeeting.locationId) : info.label }}</small>
      </button>
    </div>
    <div class="atlas-layout">
      <nav class="atlas-tabs" aria-label="选择星座">
        <div class="atlas-primary">
          <button v-for="item in mainTabs" :key="item.id" type="button" :aria-pressed="plate.id === item.id" @click="selectPlate(item.id)">{{ item.name }}</button>
        </div>
        <select v-if="otherTabs.length" class="atlas-select" aria-label="其他星座" :value="otherTabs.some(item => item.id === plate.id) ? plate.id : ''"
          @change="selectPlate(($event.target as HTMLSelectElement).value)">
          <option value="" disabled>其他星座</option>
          <option v-for="item in otherTabs" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
      </nav>

      <figure class="atlas-figure">
        <div class="atlas-wheel" :class="{ dragging }" :style="{ '--rotation': angle + 'deg', '--dial': dial + 'deg' }"
          tabindex="0" aria-label="星盘：拖动或用方向键旋转，点星查看档案"
          @keydown.self="turnKey" @pointerdown="startDrag" @pointermove="moveDrag"
          @pointerup="finishDrag" @pointercancel="finishDrag" @lostpointercapture="finishDrag">
          <i v-for="corner in ['tl','tr','bl','br']" :key="corner" :class="'atlas-cross '+corner" aria-hidden="true"></i>
          <div class="atlas-rotor">
            <canvas ref="canvas" class="atlas-art" width="1000" height="1000" aria-hidden="true"></canvas>
            <svg class="atlas-lines" viewBox="0 0 100 100" aria-hidden="true">
              <line v-for="line in chart.links" :key="line.id" :class="{ unlit: !line.lit, inked: fresh.has(line.source.id) || fresh.has(line.target.id) }"
                :style="{ stroke: line.lit ? line.color : undefined }"
                :x1="line.source.x" :y1="line.source.y" :x2="line.target.x" :y2="line.target.y"/>
            </svg>
            <template v-for="star in chart.stars" :key="star.id">
              <button v-if="star.lit" class="atlas-star" :class="{ above: labelAbove(star), inked: fresh.has(star.id), plucking: pluck === star.id }"
                :style="{left:star.x+'%',top:star.y+'%'}" type="button"
                :aria-pressed="selected?.id === star.id" :aria-label="network.people.get(star.id)?.name"
                :data-atlas-star="star.id" @click="choose(star)">
                <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 0L18.8 11L25.8 6.2L21 13.2L32 16L21 18.8L25.8 25.8L18.8 21L16 32L13.2 21L6.2 25.8L11 18.8L0 16L11 13.2L6.2 6.2L13.2 11Z"/></svg>
                <span>{{ network.people.get(star.id)?.name }}</span>
              </button>
              <span v-else class="atlas-star unlit" :class="{ above: labelAbove(star) }" :style="{left:star.x+'%',top:star.y+'%'}" aria-hidden="true">
                <svg viewBox="0 0 32 32"><path d="M16 1L19 12L31 16L19 20L16 31L12 20L1 16L12 12Z"/></svg><span>未显影</span>
              </span>
            </template>
          </div>
          <svg class="atlas-dial" viewBox="0 0 1000 1000" aria-hidden="true"><path d="M480 11L520 11L500 63Z" fill="#bc452f" stroke="#fff5df" stroke-width="3"/><circle cx="500" cy="25" r="5.2" fill="#fff2d4"/></svg>
        </div>
        <figcaption class="atlas-toolbar">
          <small>{{ plate.title }} · {{ knownCount }}/{{ plate.ids.length }}</small>
          <button type="button" :disabled="!chart.stars.some(star => star.lit)" :aria-pressed="listening" @click="playScore">
            <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none" aria-hidden="true"><path d="M4 10V14M8 6V18M12 3V21M16 7V17M20 10V14"/></svg>
            {{ listening ? '停止' : '听星谱' }}
          </button>
        </figcaption>
        <small v-if="soundError" class="atlas-sound-error" role="status">此处暂时听不到星谱。</small>
        <div v-if="chart.pages > 1" class="atlas-pager" aria-label="翻阅底片">
          <button type="button" :disabled="chart.page === 0" aria-label="上一张底片" @click="turnPage(-1)">‹</button>
          <span>{{ chart.page + 1 }} / {{ chart.pages }}</span>
          <button type="button" :disabled="chart.page === chart.pages - 1" aria-label="下一张底片" @click="turnPage(1)">›</button>
        </div>
      </figure>

      <aside class="atlas-inspector">
        <article class="atlas-record" aria-live="polite">
          <template v-if="selectedCard && selected && detail">
            <div class="atlas-person">
              <MapCharacterAvatar class="atlas-avatar" :person-id="selected.id" :protagonist-id="isProtagonistId(selected.id) ? selected.id : undefined" :name="selectedCard.name" />
              <h3>{{ selectedCard.name }}<small>{{ selectedRole }}</small></h3>
              <span v-if="fresh.has(selected.id)" class="atlas-stamp">新入卷</span>
            </div>
            <p v-if="detail.note" class="atlas-note">{{ detail.note }}</p>
            <p v-if="detail.firstMeeting" class="atlas-fact">
              初遇 · 第 {{ Math.floor(detail.firstMeeting.at / 1440) + 1 }} 天 · {{ resolveLocationName(detail.firstMeeting.locationId) }}
            </p>
            <p v-if="detail.affinity !== null" class="atlas-fact atlas-affinity">
              <i :style="{ background: affinityColor(detail.affinity) }"></i>
              {{ affinityTier(detail.affinity).label }} · 好感 {{ detail.affinity }}
            </p>
            <div v-if="sisterPlates.length" class="atlas-affiliations" aria-label="也在这些星座">
              <span>同一颗星，也在</span>
              <button v-for="item in sisterPlates" :key="item.id" type="button" @click="selectPlate(item.id, selected.id)">{{ item.name }} ›</button>
            </div>
            <button class="atlas-action" type="button" @click="emit('profile', selected.id)">查看人物档案 <span>↗</span></button>
          </template>
          <p v-else class="atlas-note">这张底片还没有点亮的星。</p>
        </article>
        <slot name="mesh" />
      </aside>
    </div>
  </section>
</template>
