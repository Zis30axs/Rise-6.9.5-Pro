<script setup lang="ts">
import NovelNpcPortrait from './NovelNpcPortrait.vue';
import NovelLive2DPortrait from './NovelLive2DPortrait.vue';
import SoyoLive2D from './SoyoLive2D.vue';
import type { NovelStageSlot } from './novel-portrait-focus';
import type { NovelNpcPortraitId } from './novel-npc-portraits';
import { live2dIdentity } from '../runtime/live2d-identity';

defineProps<{
  slots: readonly (NovelStageSlot & { portraitId: NovelNpcPortraitId | null })[];
  locationId: string;
  active: boolean;
  refreshToken?: number;
}>();
</script>

<template>
  <div class="novel-invitation-portraits novel-conversation-portraits"
    :style="{ gridTemplateColumns: 'repeat(' + slots.length + ', minmax(0, 1fr))' }"
    :data-conversation-slots="slots.length" aria-hidden="true">
    <div v-for="actor in slots" :key="actor.speaker" class="novel-invitation-portraits__side"
      :class="{ 'is-speaking': actor.speaking }" :data-conversation-actor="actor.speaker"
      :data-conversation-speaking="actor.speaking ? 'true' : 'false'">
      <NovelLive2DPortrait v-if="live2dIdentity(actor.speaker) === 'soyo'" :speaker="actor.speaker"
        :emotion="actor.emotion" :active="active" :dimmed="!actor.speaking" :refresh-token="refreshToken">
        <SoyoLive2D :speaker="actor.speaker" :emotion="actor.emotion" :active="active"
          :dimmed="!actor.speaking" :refresh-token="refreshToken" />
      </NovelLive2DPortrait>
      <NovelNpcPortrait v-else :portrait-id="actor.portraitId" :speaker="actor.speaker"
        :emotion="actor.emotion" :location-id="locationId" :active="active"
        :dimmed="!actor.speaking" :refresh-token="refreshToken" />
    </div>
  </div>
</template>
