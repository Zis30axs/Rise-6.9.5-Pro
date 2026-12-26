<script setup lang="ts">
import { computed, onMounted, onScopeDispose, provide, ref } from 'vue';
import StoryText from './StoryText';
import NovelBackdrop from './NovelBackdrop.vue';
import NovelDialogue from './NovelDialogue.vue';
import NovelNpcPortrait from './NovelNpcPortrait.vue';
import NovelLive2DPortrait from './NovelLive2DPortrait.vue';
import SoyoLive2D from './SoyoLive2D.vue';
import { parseNovelDialogue, type NovelSegment } from './novel-dialogue';
import { storyDisplayText } from './story-text';
import { live2dContext } from './live2d-context';
import { providePortraitViews } from './portrait-framing';
import { live2dPortraitCacheKey, createLive2dPortraitCache } from './live2d-portrait-cache';
import { live2dIdentity } from '../runtime/live2d-identity';
import { choosePhoneStageOutfit, phoneStageClock, type PhoneStageSnapshot } from '../runtime/phone-stage';
import type { WorldState } from './types';
import { getCampusInterior } from '../runtime/campus-interiors';
import { locations } from '../runtime/model';
import { travelLocalClock } from '../runtime/california';
import { characterForPerson } from './character-appearance';
import { residentialDoor, residentialDoorLabel } from '../runtime/residential-doors';

const props = defineProps<{ entry:WorldState['story'][number]; viewpoint:string; stage:PhoneStageSnapshot|null; state:WorldState; memoryScope?:string; letterHome?:boolean }>();
const emit = defineEmits<{ close: [] }>();
const entries=computed(()=>[props.entry]);
const segments = computed(() => parseNovelDialogue(storyDisplayText(props.entry.text)));
const closeButton = ref<HTMLButtonElement | null>(null),history=ref(false);
const current=ref<NovelSegment>({speaker:'',emotion:'平静',text:''});
const viewPerson=computed(()=>live2dIdentity(props.viewpoint)??(props.stage?live2dIdentity(props.stage.actorId):null));
const recognizes=(speaker:string)=>speaker===props.viewpoint||!!viewPerson.value&&live2dIdentity(speaker)===viewPerson.value;
const emotion=computed(()=>recognizes(current.value.speaker)?current.value.emotion:'平静');
const muted=computed(()=>!!current.value.speaker&&!recognizes(current.value.speaker));
const location=computed(()=>props.stage?.locationId??null);
const door=computed(()=>location.value&&props.stage?.kind==='outdoor'?residentialDoor(location.value):null);
const place=computed(()=>location.value?((door.value?residentialDoorLabel(door.value):getCampusInterior(location.value)?.label??locations.find(row=>row.id===location.value)?.name)??'地点未记录'):'地点未记录');
const clock=computed(()=>{const base=props.stage?phoneStageClock(props.stage):props.state.clock;return location.value?travelLocalClock(location.value,base):base;});
const time=computed(()=>`${String(clock.value.hour).padStart(2,'0')}:${String(clock.value.minute).padStart(2,'0')}`);
const portraitId=computed(()=>props.stage?characterForPerson(props.stage.actorId):null);
providePortraitViews(speaker=>speaker?(live2dIdentity(speaker)??speaker):'', 'unread-city.phone-perspective-framing.v1');
const cache=createLive2dPortraitCache();provide(live2dPortraitCacheKey,cache);onScopeDispose(()=>cache.dispose());
provide(live2dContext,()=>({session:`${props.memoryScope??'local'}:phone:${props.entry.id}`,state:props.state,enabled:true,
  readOnlyOutfit:(person,status)=>props.stage&&person===viewPerson.value?choosePhoneStageOutfit(props.state,props.stage,person,status.models,props.entry.id):null}));
onMounted(()=>closeButton.value?.focus({preventScroll:true}));
</script>

<template>
  <div class="phone-perspective-mask" data-phone-perspective @click.self="emit('close')">
    <section class="phone-perspective-panel" role="dialog" aria-modal="true" aria-labelledby="uc-phone-perspective-title" @keydown.esc.stop.prevent="emit('close')">
      <header class="phone-perspective-header">
        <div><small>与此同时 · {{ viewpoint }}</small><h2 id="uc-phone-perspective-title">{{ place }} <time v-if="stage">{{ time }}</time></h2></div>
        <button ref="closeButton" type="button" data-phone-perspective-close @click="emit('close')">返回短信</button>
      </header>
      <div class="phone-perspective-stage" :data-perspective-location="location??'unknown'">
        <NovelBackdrop v-if="location" :location-id="location" :hour="clock.hour" :scene="stage?.coords" :residential-door-id="door?.id" />
        <div v-else class="phone-perspective-unknown" aria-hidden="true" />
        <NovelLive2DPortrait v-if="viewPerson==='soyo'" :speaker="viewpoint" :emotion="emotion" :dimmed="muted" :active="!history">
          <SoyoLive2D :speaker="viewpoint" :emotion="emotion" :dimmed="muted" :active="!history" />
        </NovelLive2DPortrait>
        <NovelNpcPortrait v-else :portrait-id="portraitId" :speaker="viewpoint" :emotion="emotion" :dimmed="muted" :active="!history" :location-id="location??''" />
      </div>
      <section class="phone-perspective-book reading-layer" :class="{'letter-history':history}" aria-label="对方视角正文">
        <div class="reading-paper phone-perspective-paper">
          <NovelDialogue v-show="!history" :class="{'dialogue-paper':!letterHome}" :entries="entries" :protagonist="viewpoint" :recognizes-speaker="recognizes" :read-only="true" :busy="false" :active="!history" @segment="current=$event" @history="history=true" />
          <div v-if="history" class="phone-perspective-reader dialogue-paper" role="document">
            <button type="button" @click="history=false">返回逐句阅读</button>
            <template v-for="(segment,index) in segments" :key="index">
              <article v-if="segment.speaker" class="phone-perspective-dialogue"><strong>{{segment.speaker}}</strong><p><StoryText :text="segment.text" :speaker="segment.speaker" :viewpoint="viewpoint"/></p></article>
              <p v-else class="phone-perspective-narration"><StoryText :text="segment.text"/></p>
            </template>
          </div>
        </div>
      </section>
    </section>
  </div>
</template>
