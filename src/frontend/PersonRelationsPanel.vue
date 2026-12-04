<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import IdentityRosterPicker from './IdentityRosterPicker.vue';
import { identityStrategyDossier } from './identity-strategy';
import mutsumiNeutralUrl from '../../assets/downtown-art/characters/mutsumi/uniform/neutral.webp';
import sakikoNeutralUrl from '../../assets/downtown-art/characters/sakiko/uniform/neutral.webp';
import { isProtagonistId, type ProtagonistId } from '../runtime/dual-protagonists';
import { activeProtagonist as readActiveProtagonist } from '../runtime/protagonist-world';
import { isProtagonistPerson, npcBagContext, npcBagOwner } from '../runtime/npc-world';
import {
  buildIdentityRelationshipMesh,
  getIdentityCardCatalog,
  getProtagonistBondForCard,
  isCharacterInContacts,
  resolveIdentityCardById,
  resolveLocationName,
  type IdentityMeshEdge,
  type IdentityMeshGroup,
  type IdentityMeshNode,
  type ResidentIdentityCard
} from './identity-card';
import type { ShellActions, ShellModel } from './types';

/**
 * 人物关系页：人物档案、关系网与动向。证件（学生证、通行证、身份证）在 IdentityCardPanel。
 */
const props = defineProps<{
  model: ShellModel;
  actions: ShellActions;
  initialPersonId?: string;
}>();

const emit = defineEmits<{
  fillComposer: [text: string];
  closePanel: [];
  openSocialPanel: [];
}>();

const activeProtagonist = computed<ProtagonistId>(() => readActiveProtagonist(props.model.state));
const cardCatalog = computed<ResidentIdentityCard[]>(() =>
  getIdentityCardCatalog(props.model.state, activeProtagonist.value)
);
const selectedCardId = ref<string>(props.initialPersonId || activeProtagonist.value);
const showStandingFigure = ref<boolean>(false);
const actionFeedback = ref<string>('');

watch(
  () => props.initialPersonId,
  (nextId) => {
    selectedCardId.value = nextId || activeProtagonist.value;
    actionFeedback.value = '';
  }
);

const activeCard = computed<ResidentIdentityCard>(() =>
  resolveIdentityCardById(selectedCardId.value, props.model.state, activeProtagonist.value)
);

const protagonistBond = computed(() =>
  getProtagonistBondForCard(activeCard.value, activeProtagonist.value, props.model.state.contacts)
);

const isAtAnchorZone = computed<boolean>(
  () => props.model.state.locationId === activeCard.value.anchorZoneId
);

const currentLocationLabel = computed<string>(() =>
  resolveLocationName(props.model.state.locationId)
);

/** What this person is carrying now; playable protagonists keep their own inventory elsewhere. */
const heldItems = computed(() => {
  const card = activeCard.value;
  if (isProtagonistId(card.id) || isProtagonistPerson(card.personId)) return [];
  const contact = props.model.state.contacts.find(row =>
    row.id === card.id || row.id === card.personId || row.sourcePersonId === card.personId);
  const owner = contact ? npcBagOwner(contact) : card.personId;
  return owner ? npcBagContext(props.model.state, [owner])[0]?.items ?? [] : [];
});

const standingPreviewUrl = computed<string | null>(() => {
  if (activeCard.value.id === 'bang-mutsumi') return mutsumiNeutralUrl;
  if (activeCard.value.id === 'sakiko') return sakikoNeutralUrl;
  return null;
});

function selectCard(cardId: string) {
  selectedCardId.value = cardId;
  actionFeedback.value = '';
}

// ============================================================================
// Interactive Relationship Mesh Graph (可视化人际关系网状图)
// ============================================================================
const meshFilter = ref<IdentityMeshGroup>('all');
const meshEdgeMode = ref<'direct' | 'all' | 'focus'>('direct');
const meshZoom = ref<number>(1);
const meshPanX = ref<number>(0);
const meshPanY = ref<number>(0);

function zoomInMesh() {
  meshZoom.value = Math.min(2.5, Number((meshZoom.value + 0.2).toFixed(2)));
}
function zoomOutMesh() {
  meshZoom.value = Math.max(0.6, Number((meshZoom.value - 0.2).toFixed(2)));
}
function resetMeshZoom() {
  meshZoom.value = 1;
  meshPanX.value = 0;
  meshPanY.value = 0;
}

function onMeshWheel(event: WheelEvent) {
  event.preventDefault();
  const delta = event.deltaY < 0 ? 0.1 : -0.1;
  meshZoom.value = Math.min(2.5, Math.max(0.6, Number((meshZoom.value + delta).toFixed(2))));
}

const selectedMeshNodeId = ref<string>('');
const customNodeOffsets = reactive<Record<string, { x: number; y: number }>>({});
const svgCanvasRef = ref<SVGSVGElement | null>(null);
let draggingNodeId: string | null = null;
let nodeDragPointerId: number | null = null;
let nodeDragMoved = false;

const baseMesh = computed(() =>
  buildIdentityRelationshipMesh(
    activeCard.value,
    props.model.state,
    activeProtagonist.value,
    meshFilter.value
  )
);

const meshNodes = computed<IdentityMeshNode[]>(() =>
  baseMesh.value.nodes.map((node) => {
    const custom = customNodeOffsets[`${activeCard.value.id}:${node.id}`];
    return custom ? { ...node, x: custom.x, y: custom.y } : node;
  })
);

const meshNodeMap = computed(() => new Map(meshNodes.value.map((n) => [n.id, n])));

const meshEdges = computed<
  Array<
    IdentityMeshEdge & {
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      mx: number;
      my: number;
      isHighlighted: boolean;
    }
  >
>(() => {
  const focusId = selectedMeshNode.value?.id;
  return baseMesh.value.edges
    .filter((edge) => {
      if (meshEdgeMode.value === 'direct') {
        return edge.kind === 'primary';
      }
      if (meshEdgeMode.value === 'focus') {
        if (!focusId) return edge.kind === 'primary';
        return edge.sourceId === focusId || edge.targetId === focusId;
      }
      return true;
    })
    .map((edge) => {
      const s = meshNodeMap.value.get(edge.sourceId);
      const t = meshNodeMap.value.get(edge.targetId);
      if (!s || !t) return null;
      const isHighlighted =
        !focusId ||
        focusId === activeCard.value.id ||
        edge.sourceId === focusId ||
        edge.targetId === focusId;
      return {
        ...edge,
        x1: s.x,
        y1: s.y,
        x2: t.x,
        y2: t.y,
        mx: Math.round((s.x + t.x) / 2),
        my: Math.round((s.y + t.y) / 2),
        isHighlighted
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
});

const selectedMeshNode = computed<IdentityMeshNode>(() => {
  const found = meshNodes.value.find((n) => n.id === selectedMeshNodeId.value);
  if (found) return found;
  const nonCenter = meshNodes.value.find((n) => n.id === activeProtagonist.value && !n.isCenter);
  return nonCenter ?? meshNodes.value.find((n) => !n.isCenter) ?? meshNodes.value[0];
});

const selectedNodeConnectedEdges = computed(() => {
  const targetId = selectedMeshNode.value?.id;
  if (!targetId) return [];
  return meshEdges.value
    .filter((edge) => edge.sourceId === targetId || edge.targetId === targetId)
    .map((edge) => {
      const otherId = edge.sourceId === targetId ? edge.targetId : edge.sourceId;
      const otherNode = meshNodeMap.value.get(otherId);
      return {
        id: edge.id,
        otherId,
        otherName: otherNode?.name ?? otherId,
        label: edge.label,
        affinity: edge.affinity,
        kind: edge.kind
      };
    });
});

watch(activeCard, () => {
  actionFeedback.value = '';
  selectedMeshNodeId.value = '';
  showStandingFigure.value = false;
});

function resetMeshLayout() {
  for (const key of Object.keys(customNodeOffsets)) {
    delete customNodeOffsets[key];
  }
}

function startMeshNodeDrag(node: IdentityMeshNode, event: PointerEvent) {
  if (event.button !== 0) return;
  event.stopPropagation();
  draggingNodeId = node.id;
  nodeDragPointerId = event.pointerId;
  nodeDragMoved = false;
  (event.currentTarget as Element).setPointerCapture(event.pointerId);
}

function moveMeshNodeDrag(event: PointerEvent) {
  if (!draggingNodeId || event.pointerId !== nodeDragPointerId || !svgCanvasRef.value) return;
  const rect = svgCanvasRef.value.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const svgX = Math.round(((event.clientX - rect.left) / rect.width) * 680);
  const svgY = Math.round(((event.clientY - rect.top) / rect.height) * 380);
  const clampedX = Math.max(48, Math.min(632, svgX));
  const clampedY = Math.max(44, Math.min(336, svgY));
  customNodeOffsets[`${activeCard.value.id}:${draggingNodeId}`] = { x: clampedX, y: clampedY };
  nodeDragMoved = true;
}

function endMeshNodeDrag(node: IdentityMeshNode, event: PointerEvent) {
  if (event.pointerId !== nodeDragPointerId) return;
  if (!nodeDragMoved) {
    selectedMeshNodeId.value = node.id;
  } else {
    selectedMeshNodeId.value = node.id;
  }
  draggingNodeId = null;
  nodeDragPointerId = null;
}

function jumpToNodeIdentityCard(node: IdentityMeshNode) {
  if (!node.hasCard || node.id === activeCard.value.id) return;
  selectCard(node.id);
}

// ============================================================================
// World Actions (Save Contact, Travel, Natural Greeting / SMS)
// ============================================================================
function registerMutsumiToContacts() {
  const card = activeCard.value;
  const existing = isCharacterInContacts(card, props.model.state.contacts);
  if (existing) {
    actionFeedback.value = `${card.name}已在当前人际档案中登记。`;
    return;
  }
  props.actions.dispatch({
    type: 'save_contact',
    id: card.id,
    name: card.name,
    portraitId: 'claude',
    sourcePersonId: null,
    summary:
      activeProtagonist.value === 'sakiko'
        ? '自幼相识的青梅竹马，同为 Ave Mujica 成员（代号 Mortis），常在校园图书馆东侧花坛照料绿植。'
        : '月之森时期的同班同学、前 CRYCHIC 吉他手，性格安静寡言，常在校园图书馆东侧花坛照料绿植。'
  });
  actionFeedback.value = `已将「${card.name}」正式收录至当前人际通讯录。`;
}

function travelToAnchorLocation() {
  const targetZone = activeCard.value.anchorZoneId;
  if (props.model.state.locationId === targetZone) {
    actionFeedback.value = `当前已在${activeCard.value.anchorZoneLabel}。`;
    return;
  }
  props.actions.dispatch({
    type: 'novel_travel',
    locationId: targetZone
  });
  actionFeedback.value = `已动身前往${activeCard.value.anchorZoneLabel}。`;
}

function composeGreetingToCardHolder() {
  const card = activeCard.value;
  if (card.id === 'bang-mutsumi') {
    const prompt =
      activeProtagonist.value === 'sakiko'
        ? '我在图书馆东侧的花坛旁找到正在照料绿植的若叶睦，轻声唤了她的名字。'
        : '我在图书馆东侧的花坛边走近若叶睦，温和地向她打招呼，问她今天在种什么。';
    emit('fillComposer', prompt);
    emit('closePanel');
    return;
  }
  emit('fillComposer', `我走近${card.name}，主动向对方打招呼。`);
  emit('closePanel');
}

function composeSmsToCardHolder() {
  const card = activeCard.value;
  if (card.id === 'bang-mutsumi') {
    const smsPrompt =
      activeProtagonist.value === 'sakiko'
        ? '给若叶睦发短信：睦，今天排练前有空吗？我们在图书馆东侧见一面。'
        : '给若叶睦发短信：小睦，现在在图书馆那边吗？我有话想找你聊聊。';
    emit('fillComposer', smsPrompt);
    emit('closePanel');
    return;
  }
  emit('fillComposer', `给${card.name}发短信：今天有空见一面吗？`);
  emit('closePanel');
}

const strategyDossier = computed(() => identityStrategyDossier(activeCard.value.id, activeCard.value.personId, props.model.state, activeCard.value));
const strategyTime = (at: number) => '第 ' + (Math.floor(at / 1440) + 1) + ' 天 ' + String(Math.floor(at % 1440 / 60)).padStart(2, '0') + ':' + String(at % 60).padStart(2, '0');
const strategyKindLabel = (kind: string) => ({ start: '开始国策', complete: '完成国策', cancel: '取消国策', bypass: '跳过国策', decision: '执行决议', narrative: '剧情进展', major_event: '重大事件', spirit_expired: '民族精神到期', balance: '心境偏移' } as Record<string, string>)[kind] ?? kind;
</script>

<template>
  <section class="idcard-panel person-panel" aria-label="人物关系">
    <header class="idcard-header">
      <div class="idcard-header-top">
        <div class="idcard-title-group">
          <span class="idcard-eyebrow">人物关系</span>
          <h4 class="idcard-main-title">
            {{ activeCard.name }}
            <span class="idcard-native-name">{{ activeCard.gradeOrTitle }}</span>
          </h4>
        </div>
      </div>
      <IdentityRosterPicker
        :card-catalog="cardCatalog"
        :active-id="activeCard.id"
        :active-protagonist="activeProtagonist"
        @select="selectCard"
      />
    </header>

    <!-- 人物档案：简介、特点与立绘 -->
    <section class="person-profile">
      <div class="person-profile-photo">
        <MapCharacterAvatar class="idcard-avatar" :person-id="activeCard.id" :protagonist-id="isProtagonistId(activeCard.id) ? activeCard.id : undefined" :name="activeCard.name" />
      </div>
      <div class="person-profile-body">
        <p class="person-profile-family">{{ activeCard.familySummary }}</p>
        <p v-for="(para, idx) in activeCard.bioParagraphs" :key="idx">{{ para }}</p>
        <p v-if="activeCard.quote" class="person-profile-quote">{{ activeCard.quote }}</p>
        <div class="idcard-trait-list">
          <span v-for="trait in activeCard.traits" :key="trait" class="idcard-trait-chip">{{ trait }}</span>
        </div>
        <div v-if="heldItems.length" class="person-held-items" data-person-held-items>
          <h6>随身物品</h6>
          <ul>
            <li v-for="item in heldItems" :key="item.itemId">{{ item.name }} <small>× {{ item.quantity }}{{ item.unit }}</small></li>
          </ul>
        </div>
        <button
          v-if="standingPreviewUrl"
          type="button"
          class="idcard-standing-toggle"
          @click="showStandingFigure = !showStandingFigure"
        >
          {{ showStandingFigure ? '收起立绘' : '查看立绘' }}
        </button>
      </div>
    </section>
    <div v-if="standingPreviewUrl && showStandingFigure" class="idcard-standing-drawer">
      <div class="idcard-standing-visual">
        <img :src="standingPreviewUrl" :alt="`${activeCard.name}立绘`" />
      </div>
    </div>

    <section class="idcard-mesh-section" aria-label="人际关系网状拓扑图">
      <header class="idcard-mesh-header">
        <div class="idcard-mesh-title-block">
          <h5>{{ activeCard.name }} · 人际羁绊网状图</h5>
          <span class="idcard-mesh-subtitle">
            好感与身份层级优先显现 · 支持滚轮/按钮放大 · 切换圈层与连线模式避免遮挡 · 当前：{{ currentLocationLabel }}
          </span>
        </div>

        <!-- Mesh Control Toolbar: Categories + Edge Mode + Zoom -->
        <div class="idcard-mesh-toolbar-wrap">
          <!-- Category Filter Bar -->
          <div class="idcard-mesh-filter-bar" role="group" aria-label="筛选关系圈层">
            <button
              type="button"
              class="idcard-mesh-filter-btn"
              :class="{ active: meshFilter === 'all' }"
              @click="meshFilter = 'all'"
            >
              全部关系
            </button>
            <button
              type="button"
              class="idcard-mesh-filter-btn family"
              :class="{ active: meshFilter === 'family' }"
              @click="meshFilter = 'family'"
            >
              至亲家庭
            </button>
            <button
              type="button"
              class="idcard-mesh-filter-btn campus"
              :class="{ active: meshFilter === 'campus' }"
              @click="meshFilter = 'campus'"
            >
              学园同窗
            </button>
            <button
              type="button"
              class="idcard-mesh-filter-btn mujica"
              :class="{ active: meshFilter === 'mujica' }"
              @click="meshFilter = 'mujica'"
            >
              Ave Mujica
            </button>
            <button
              type="button"
              class="idcard-mesh-filter-btn crychic"
              :class="{ active: meshFilter === 'crychic' }"
              @click="meshFilter = 'crychic'"
            >
              CRYCHIC
            </button>
            <button
              type="button"
              class="idcard-mesh-filter-btn legal"
              :class="{ active: meshFilter === 'legal' }"
              @click="meshFilter = 'legal'"
            >
              事务伙伴
            </button>
          </div>

          <!-- Edge Display Mode (Anti-Clutter) & Zoom Controls -->
          <div class="idcard-mesh-action-controls">
            <!-- Edge Clutter Reducer -->
            <div class="idcard-mesh-edge-mode-bar" role="group" aria-label="连线显示模式">
              <button
                type="button"
                class="idcard-mesh-mode-btn"
                :class="{ active: meshEdgeMode === 'direct' }"
                title="仅展示与持证人的直接好感连线，隐藏次级交叉线以防遮挡"
                @click="meshEdgeMode = 'direct'"
              >
                主从直连
              </button>
              <button
                type="button"
                class="idcard-mesh-mode-btn"
                :class="{ active: meshEdgeMode === 'all' }"
                title="展示全部人物交叉羁绊网线"
                @click="meshEdgeMode = 'all'"
              >
                全交叉网
              </button>
              <button
                type="button"
                class="idcard-mesh-mode-btn"
                :class="{ active: meshEdgeMode === 'focus' }"
                title="仅显示与当前选定人物相连的线"
                @click="meshEdgeMode = 'focus'"
              >
                选中聚焦
              </button>
            </div>

            <!-- Zoom & Pan Stepper -->
            <div class="idcard-mesh-zoom-bar">
              <button
                type="button"
                class="idcard-mesh-zoom-btn"
                title="放大拓扑图（亦可滚轮滑动）"
                aria-label="放大"
                @click="zoomInMesh"
              >
                +
              </button>
              <span class="idcard-mesh-zoom-scale">{{ Math.round(meshZoom * 100) }}%</span>
              <button
                type="button"
                class="idcard-mesh-zoom-btn"
                title="缩小拓扑图"
                aria-label="缩小"
                @click="zoomOutMesh"
              >
                -
              </button>
              <button
                type="button"
                class="idcard-mesh-zoom-btn reset"
                title="恢复 100% 原始缩放"
                @click="resetMeshZoom"
              >
                重置缩放
              </button>
            </div>

            <button
              type="button"
              class="idcard-mesh-reset-btn"
              title="恢复默认节点拓扑位置"
              @click="resetMeshLayout"
            >
              重置位置
            </button>
          </div>
        </div>
      </header>

      <!-- SVG Interactive Network Topology Canvas (Zoomable & Draggable) -->
      <div class="idcard-mesh-canvas-wrap" @wheel="onMeshWheel">
        <svg
          ref="svgCanvasRef"
          class="idcard-mesh-svg"
          viewBox="0 0 680 380"
          role="img"
          :aria-label="`${activeCard.name}的人际关系网状图`"
          @pointermove="moveMeshNodeDrag"
        >
          <defs>
            <radialGradient id="mesh-center-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="rgba(148, 212, 178, 0.28)" />
              <stop offset="65%" stop-color="rgba(148, 212, 178, 0.06)" />
              <stop offset="100%" stop-color="rgba(14, 24, 21, 0)" />
            </radialGradient>
          </defs>

          <!-- Zoom Transform Layer -->
          <g :transform="`scale(${meshZoom})`" transform-origin="340 190">
            <!-- Background Orbital Radar Rings -->
            <circle cx="340" cy="190" r="175" fill="url(#mesh-center-glow)" />
            <ellipse cx="340" cy="190" rx="188" ry="106" class="idcard-mesh-orbit-ring" />
            <ellipse cx="340" cy="190" rx="242" ry="136" class="idcard-mesh-orbit-ring outer" />
            <line x1="60" y1="190" x2="620" y2="190" class="idcard-mesh-axis-line" />
            <line x1="340" y1="24" x2="340" y2="356" class="idcard-mesh-axis-line" />

            <!-- Relationship Edges (Primary Spokes + Inter-Character Cross Mesh) -->
            <g class="idcard-mesh-edges">
              <g
                v-for="edge in meshEdges"
                :key="edge.id"
                class="idcard-mesh-edge-group"
                :class="[
                  `kind-${edge.kind}`,
                  `group-${edge.group}`,
                  { dimmed: !edge.isHighlighted }
                ]"
              >
                <line
                  :x1="edge.x1"
                  :y1="edge.y1"
                  :x2="edge.x2"
                  :y2="edge.y2"
                  class="idcard-mesh-edge-line"
                  :stroke-width="edge.kind === 'primary' ? Math.max(2.0, edge.affinity / 26) : 1.3"
                />
                <!-- Edge Midpoint Label Pill -->
                <g
                  v-if="edge.kind === 'primary' || edge.isHighlighted"
                  :transform="`translate(${edge.mx}, ${edge.my})`"
                  class="idcard-mesh-edge-badge"
                >
                  <rect
                    :x="edge.kind === 'primary' ? -34 : -42"
                    y="-9"
                    :width="edge.kind === 'primary' ? 68 : 84"
                    height="18"
                    rx="9"
                  />
                  <text x="0" y="3.5" text-anchor="middle">{{ edge.label }}</text>
                </g>
              </g>
            </g>

            <!-- Relationship Nodes (Affinity Priority Top + Avatar Center + Role Priority Bottom + Name Subordinate) -->
            <g class="idcard-mesh-nodes">
              <g
                v-for="node in meshNodes"
                :key="node.id"
                class="idcard-mesh-node"
                :class="[
                  `group-${node.group}`,
                  {
                    'is-center': node.isCenter,
                    'is-selected': selectedMeshNode?.id === node.id,
                    'is-protagonist': node.isCurrentProtagonist
                  }
                ]"
                :data-mesh-node="node.id"
                @pointerdown="startMeshNodeDrag(node, $event)"
                @pointerup="endMeshNodeDrag(node, $event)"
                @pointercancel="endMeshNodeDrag(node, $event)"
              >
                <!-- 1. Top Affinity Badge (Highest Visual Priority) -->
                <g :transform="`translate(${node.x}, ${node.y - (node.isCenter ? 36 : 28)})`" class="idcard-node-affinity-pill">
                  <rect
                    :x="node.isCenter ? -36 : -30"
                    y="-9"
                    :width="node.isCenter ? 72 : 60"
                    height="18"
                    rx="9"
                    class="idcard-mesh-affinity-bg"
                    :class="{
                      high: node.affinity >= 80,
                      mid: node.affinity >= 60 && node.affinity < 80,
                      center: node.isCenter
                    }"
                  />
                  <text x="0" y="3.5" text-anchor="middle" class="idcard-mesh-affinity-text">
                    {{ node.isCenter ? '★ 持证人' : `★ ${node.affinity}` }}
                  </text>
                </g>

                <!-- 2. Outer Pulse Halo for Center or Selected Node -->
                <circle
                  v-if="node.isCenter || selectedMeshNode?.id === node.id || node.isCurrentProtagonist"
                  :cx="node.x"
                  :cy="node.y"
                  :r="node.isCenter ? 35 : 27"
                  class="idcard-mesh-node-halo"
                />

                <!-- 3. Node Background Circle -->
                <circle
                  :cx="node.x"
                  :cy="node.y"
                  :r="node.isCenter ? 29 : 22"
                  class="idcard-mesh-node-bg"
                />

                <!-- 4. Character Portrait Image inside Node Circle -->
                <foreignObject
                  :x="node.x - (node.isCenter ? 28 : 21)"
                  :y="node.y - (node.isCenter ? 28 : 21)"
                  :width="node.isCenter ? 56 : 42"
                  :height="node.isCenter ? 56 : 42"
                  class="idcard-mesh-avatar"
                >
                  <MapCharacterAvatar class="idcard-avatar" :person-id="node.id" :protagonist-id="isProtagonistId(node.id) ? node.id : undefined" :name="node.name" />
                </foreignObject>

                <!-- 5. Node Border Ring -->
                <circle
                  :cx="node.x"
                  :cy="node.y"
                  :r="node.isCenter ? 28.5 : 21.5"
                  class="idcard-mesh-node-ring"
                />

                <!-- 6. Identity / Role Priority Pill (Below Avatar, Bold Prominent) -->
                <g :transform="`translate(${node.x}, ${node.y + (node.isCenter ? 36 : 28)})`" class="idcard-node-role-pill">
                  <rect
                    :x="-Math.max(48, Math.min(68, node.roleLabel.length * 6.6))"
                    y="-10"
                    :width="Math.max(96, Math.min(136, node.roleLabel.length * 13.2))"
                    height="20"
                    rx="6"
                    class="idcard-mesh-role-bg"
                    :class="{ 'is-selected': selectedMeshNode?.id === node.id }"
                  />
                  <text x="0" y="3.5" text-anchor="middle" class="idcard-mesh-role-text">
                    {{ node.roleLabel.length > 9 ? node.roleLabel.slice(0, 8) + '…' : node.roleLabel }}
                  </text>
                </g>

                <!-- 7. Character Name (Subordinate Secondary Label) -->
                <g :transform="`translate(${node.x}, ${node.y + (node.isCenter ? 57 : 49)})`" class="idcard-node-name-pill">
                  <text x="0" y="3" text-anchor="middle" class="idcard-mesh-name-subtext">
                    {{ node.name }}
                  </text>
                </g>
              </g>
            </g>
          </g>
        </svg>

        <!-- Mesh Legend Bar -->
        <div class="idcard-mesh-legend">
          <span class="legend-item"><i class="dot family"></i> 至亲家庭</span>
          <span class="legend-item"><i class="dot campus"></i> 学园同窗</span>
          <span class="legend-item"><i class="dot mujica"></i> Ave Mujica</span>
          <span class="legend-item"><i class="dot crychic"></i> CRYCHIC · MyGO</span>
          <span class="legend-item"><i class="dot legal"></i> 事务伙伴</span>
          <span class="legend-item"><i class="line-sample direct"></i> 直连好感度</span>
          <span class="legend-item"><i class="line-sample cross"></i> 交叉羁绊网</span>
        </div>
      </div>

      <!-- Selected Node & Current Protagonist Inspector Dossier -->
      <div class="idcard-dossier-grid">
        <!-- Left: Selected Node Details in the Mesh -->
        <section v-if="selectedMeshNode" class="idcard-dossier-card">
          <div class="idcard-dossier-head">
            <div class="idcard-inspector-person">
              <MapCharacterAvatar
                class="idcard-avatar idcard-inspector-avatar"
                :person-id="selectedMeshNode.id" :protagonist-id="isProtagonistId(selectedMeshNode.id) ? selectedMeshNode.id : undefined"
                :name="selectedMeshNode.name"
                role="img"
                aria-hidden="false"
                :aria-label="selectedMeshNode.name"
              />
              <div>
                <h5>
                  {{ selectedMeshNode.name }}
                  <small class="idcard-inspector-group">{{ selectedMeshNode.groupLabel }}</small>
                </h5>
                <p class="idcard-bond-role">{{ selectedMeshNode.roleLabel }}</p>
              </div>
            </div>
            <span class="idcard-affinity-pill">{{ selectedMeshNode.statusTag }}</span>
          </div>

          <div
            v-if="!selectedMeshNode.isCenter"
            class="idcard-affinity-bar"
            role="progressbar"
            :aria-valuenow="selectedMeshNode.affinity"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              class="idcard-affinity-fill"
              :style="{ width: `${Math.min(100, Math.max(8, selectedMeshNode.affinity))}%` }"
            ></div>
          </div>

          <p class="idcard-bond-note">{{ selectedMeshNode.note }}</p>

          <!-- Cross-connections of this selected node -->
          <div v-if="selectedNodeConnectedEdges.length" class="idcard-node-cross-list">
            <span
              v-for="link in selectedNodeConnectedEdges"
              :key="link.id"
              class="idcard-node-cross-chip"
              :class="{ cross: link.kind === 'cross' }"
              @click="selectedMeshNodeId = link.otherId"
            >
              ↔ {{ link.otherName }}（{{ link.label }}）
            </span>
          </div>

          <div v-if="selectedMeshNode.hasCard && !selectedMeshNode.isCenter" class="idcard-inspector-actions">
            <button
              type="button"
              class="idcard-jump-card-btn"
              @click="jumpToNodeIdentityCard(selectedMeshNode)"
            >
              查看「{{ selectedMeshNode.name }}」的关系
            </button>
          </div>
        </section>

        <!-- Right: Current Protagonist Relationship Card -->
        <section class="idcard-dossier-card">
          <div class="idcard-dossier-head">
            <h5>与当前视角主角（{{ protagonistBond.protagonistName }}）的实时羁绊</h5>
            <span class="idcard-affinity-pill">{{ protagonistBond.statusTag }}</span>
          </div>
          <p class="idcard-bond-role">{{ protagonistBond.roleLabel }}</p>
          <div
            class="idcard-affinity-bar"
            role="progressbar"
            :aria-valuenow="protagonistBond.affinity"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              class="idcard-affinity-fill"
              :style="{ width: `${Math.min(100, Math.max(8, protagonistBond.affinity))}%` }"
            ></div>
          </div>
          <p class="idcard-bond-note">{{ protagonistBond.note }}</p>
        </section>
      </div>
    </section>

    <!-- 全知档案：放在关系网之后，默认收起 -->
    <details class="idcard-strategy-section" data-omniscient-dossier>
      <summary class="idcard-strategy-summary"><div><h5>全知档案 · 战略与行动</h5><small>真实世界状态，不改变人物自身认知</small></div><b>全知模式</b></summary>
      <div v-if="strategyDossier.owner" class="idcard-strategy-grid">
        <article><h6>当前国策</h6><strong>{{ strategyDossier.focus?.title ?? '暂无进行中的国策' }}</strong><p v-if="strategyDossier.focus">进度 {{ strategyDossier.focus.percent }}% · {{ strategyDossier.focus.progress }}/{{ strategyDossier.focus.duration }} 分钟</p><p>控制：{{ strategyDossier.controller==='auto'?'AI 托管':'手动' }}</p><small>已完成：{{ strategyDossier.completed.join('、')||'无' }}</small></article>
        <article><h6>领导者特质</h6><p v-for="x in strategyDossier.traits" :key="x">{{ x }}</p><p v-if="!strategyDossier.traits.length">暂无</p></article>
        <article><h6>民族精神</h6><p v-for="x in strategyDossier.spirits" :key="x.title">{{ x.title }} · {{ x.expiresAt===null?'持续':strategyTime(x.expiresAt)+' 到期' }}</p><p v-if="!strategyDossier.spirits.length">暂无</p></article>
      </div>
      <div v-else-if="strategyDossier.npcTraits.length || strategyDossier.npcFocusNodes.length" class="idcard-npc-traits-block">
        <template v-if="strategyDossier.npcTraits.length">
          <div class="idcard-npc-traits-head">
            <span class="idcard-npc-traits-title">人物特质 · 顾问禀赋</span>
            <div class="idcard-npc-advisor-pills">
              <span v-for="place in strategyDossier.advisorPlacements" :key="`${place.bandId}:${place.seat}`" class="idcard-npc-advisor-pill is-active">
                顾问生效中 · {{ place.bandName }} · {{ place.seatLabel }}
              </span>
              <span v-if="!strategyDossier.advisorPlacements.length" class="idcard-npc-advisor-pill">
                未任用 · 可于乐队内阁任命
              </span>
            </div>
          </div>
          <div class="idcard-npc-traits-grid">
            <article v-for="item in strategyDossier.npcTraits" :key="item.id" class="idcard-npc-trait-card">
              <div class="idcard-npc-trait-top">
                <span class="idcard-npc-trait-icon" aria-hidden="true">{{ item.icon }}</span>
                <div class="idcard-npc-trait-titles">
                  <strong>{{ item.title }}</strong>
                  <small>{{ item.category }}<template v-if="item.recommendedSeat"> · 推荐 {{ item.recommendedSeat }}</template></small>
                </div>
              </div>
              <p class="idcard-npc-trait-summary">{{ item.summary }}</p>
              <div v-if="item.modifiers.length" class="idcard-npc-trait-mods">
                <span v-for="mod in item.modifiers" :key="mod" class="idcard-npc-trait-mod">{{ mod }}</span>
              </div>
            </article>
          </div>
        </template>
        <div v-if="strategyDossier.npcFocusNodes.length" class="idcard-npc-focus-block" data-npc-focus-block>
          <div class="idcard-npc-traits-head">
            <span class="idcard-npc-traits-title">个人国策 · 自主轨迹</span>
            <span class="idcard-npc-advisor-pill is-active">AI 自主推进</span>
          </div>
          <article v-if="strategyDossier.mutsumiBalance" class="idcard-strategy-block idcard-bop-card" data-mutsumi-bop>
            <div class="idcard-bop-head">
              <span class="idcard-bop-title">心境天平 · 本我与舞台防卫</span>
              <span class="idcard-bop-badge" :class="`is-${strategyDossier.mutsumiBalance.side}`">
                {{ strategyDossier.mutsumiBalance.tierLabel }}（{{ strategyDossier.mutsumiBalance.value > 0 ? `+${strategyDossier.mutsumiBalance.value}` : strategyDossier.mutsumiBalance.value }}）
              </span>
            </div>
            <div class="idcard-bop-poles">
              <span>{{ strategyDossier.mutsumiBalance.poleLeft }} (-100)</span>
              <span>{{ strategyDossier.mutsumiBalance.poleRight }} (+100)</span>
            </div>
            <div
              class="idcard-bop-track"
              role="meter"
              :aria-label="`若叶睦心境天平：${strategyDossier.mutsumiBalance.tierLabel}`"
              :aria-valuenow="strategyDossier.mutsumiBalance.value"
              aria-valuemin="-100"
              aria-valuemax="100"
            >
              <span class="idcard-bop-center-tick" aria-hidden="true"></span>
              <span class="idcard-bop-needle" :style="{ left: strategyDossier.mutsumiBalance.markerPercent + '%' }"></span>
            </div>
            <p class="idcard-bop-summary">{{ strategyDossier.mutsumiBalance.summary }}</p>
          </article>
          <article class="idcard-strategy-block idcard-npc-focus-current">
            <strong>{{ strategyDossier.npcFocus?.title ?? (strategyDossier.npcCompleted.length ? '当前阶段国策已告一段落' : '待命 · 等待下一时段展开日程') }}</strong>
            <p v-if="strategyDossier.npcFocus">
              进度 {{ strategyDossier.npcFocus.percent }}% · {{ strategyDossier.npcFocus.progress }}/{{ strategyDossier.npcFocus.duration }} 分钟
            </p>
            <div v-if="strategyDossier.npcFocus" class="idcard-npc-focus-bar" role="progressbar" :aria-label="strategyDossier.npcFocus.title" :aria-valuenow="strategyDossier.npcFocus.percent" aria-valuemin="0" aria-valuemax="100">
              <span :style="{ width: strategyDossier.npcFocus.percent + '%' }"></span>
            </div>
            <small>已完成：{{ strategyDossier.npcCompleted.join('、') || '无' }}</small>
          </article>
          <div class="idcard-npc-focus-grid">
            <article v-for="node in strategyDossier.npcFocusNodes" :key="node.id" class="idcard-npc-focus-card" :class="`is-${node.status}`">
              <div class="idcard-npc-focus-card-head">
                <strong>{{ node.title }}</strong>
                <span class="idcard-npc-focus-status">
                  {{ node.status === 'completed' ? '已完成' : node.status === 'active' ? `推进 ${node.percent}%` : node.status === 'available' ? '待启动' : '已锁定/前置未满' }}
                </span>
              </div>
              <p v-if="node.description" class="idcard-npc-focus-desc">{{ node.description }}</p>
              <div class="idcard-npc-focus-meta">
                <span>周期 {{ node.durationDays }} 日</span>
                <span>倾向权重 {{ node.weight }}</span>
                <span v-if="node.branchGroup">互斥分支</span>
                <span v-if="node.prerequisiteTitles.length">前置：{{ node.prerequisiteTitles.join('、') }}</span>
              </div>
            </article>
          </div>
        </div>
      </div>
      <p v-else>该人物尚无独立国策档案。</p>
      <article class="idcard-strategy-block"><h6>组织与职位</h6><p v-for="x in strategyDossier.organizations" :key="x.id">{{ x.kind }} · {{ x.title }} · {{ x.detail }}</p><p v-if="!strategyDossier.organizations.length">暂无组织记录</p></article>
      <details v-if="strategyDossier.owner || strategyDossier.npcWeights.length"><summary>AI View 权重与修正来源</summary><p v-for="x in (strategyDossier.owner ? strategyDossier.weights : strategyDossier.npcWeights)" :key="x.title">{{ x.title }}：{{ x.value }} <small>{{ x.breakdown.map(y=>y.source+' '+y.operation+y.amount).join(' / ') }}</small></p></details>
      <details v-if="strategyDossier.owner"><summary>隐藏世界变量</summary><p v-for="[k,v] in strategyDossier.flags" :key="k">{{ k }} = {{ v }}</p><p v-for="[k,v] in strategyDossier.stats" :key="k">{{ k }} = {{ v }}</p></details>
      <article class="idcard-strategy-block"><h6>真实行动记录</h6><p v-for="x in strategyDossier.history" :key="x.id">{{ strategyTime(x.at) }} · {{ strategyKindLabel(x.kind) }} · {{ x.subject }} {{ x.note??'' }}</p><p v-for="x in strategyDossier.activity" :key="x.id">{{ strategyTime(x.at) }} · {{ x.title }} · {{ x.detail }}</p><p v-for="x in strategyDossier.beats" :key="x.id+'-'+x.text">Otherside · {{ x.text }}</p><p v-if="!strategyDossier.history.length&&!strategyDossier.activity.length&&!strategyDossier.beats.length">暂无行动记录</p></article>
    </details>

    <!-- Action Bar: Register Contact, Travel to Library, Compose Greeting/SMS -->
    <footer class="idcard-action-footer">
      <p v-if="actionFeedback" class="idcard-feedback-banner" role="status">
        {{ actionFeedback }}
      </p>
      <div class="idcard-action-buttons">
        <button
          v-if="activeCard.id !== activeProtagonist"
          type="button"
          class="idcard-action-btn primary"
          :disabled="protagonistBond.isRegisteredContact"
          @click="registerMutsumiToContacts"
        >
          {{ protagonistBond.isRegisteredContact ? '✓ 已收录至人际名录' : '＋ 收录至人际名录' }}
        </button>

        <button
          type="button"
          class="idcard-action-btn"
          :disabled="isAtAnchorZone"
          @click="travelToAnchorLocation"
        >
          {{ isAtAnchorZone ? `当前已在${activeCard.anchorZoneLabel}` : `前往常驻地 · ${activeCard.anchorZoneLabel}` }}
        </button>

        <button
          v-if="activeCard.id !== activeProtagonist"
          type="button"
          class="idcard-action-btn"
          @click="composeGreetingToCardHolder"
        >
          当面搭话
        </button>

        <button
          v-if="activeCard.id !== activeProtagonist"
          type="button"
          class="idcard-action-btn"
          @click="composeSmsToCardHolder"
        >
          发送短信
        </button>
      </div>
    </footer>
  </section>
</template>
