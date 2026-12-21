<script setup lang="ts">
import StoryText from './StoryText';
import { PROTAGONISTS, type ProtagonistId } from '../runtime/dual-protagonists';
import { protagonistNames } from '../runtime/protagonist-world';
import { weekMinuteLabel, type WeekSkipPreview } from '../runtime/week-skip';

defineProps<{ preview: WeekSkipPreview | null; loading: boolean; error: string }>();
defineEmits<{ close: []; retry: []; apply: [] }>();
const weekNames = (present: ProtagonistId[]) => present.map(id => protagonistNames[id]).join('、');
</script>

<template>
  <div class="court-switch-mask" role="dialog" aria-modal="true" aria-labelledby="uc-week-title">
    <section class="court-switch-dialog uc-week-dialog" data-week-recap>
      <h2 id="uc-week-title">一周回顾</h2>
      <p v-if="loading" aria-live="polite">正在翻看接下来的日子…</p>
      <template v-if="preview">
        <p class="uc-week-dates">{{ weekMinuteLabel(preview.window.fromMinute) }} → {{ weekMinuteLabel(preview.end) }}</p>
        <p v-if="preview.draft.stop">
          停在{{ protagonistNames[preview.draft.stop.owner] }}需要处理的事：{{ preview.draft.stop.reason }}
        </p>
        <p v-else-if="preview.window.scheduledStop">停在已有安排：{{ preview.window.scheduledStop.reason }}</p>
        <div class="uc-week-scroll" tabindex="0" aria-label="这几天的进展">
          <section v-for="event in preview.draft.events" :key="event.title" class="uc-week-event dialogue-paper">
            <h3>{{ event.title }}</h3>
            <p><StoryText :text="event.summary" /></p>
            <p class="uc-week-people">{{ weekNames(event.present) }}</p>
            <p v-for="(line,i) in event.dialogue" :key="i"><span>{{ protagonistNames[line.speaker] }}：</span><StoryText :speaker="protagonistNames[line.speaker]" :text="line.text" /></p>
          </section>
          <section v-for="(entry, id) in preview.draft.viewpoints" :key="id" class="uc-week-person dialogue-paper">
            <h3>{{ protagonistNames[id] }}</h3>
            <p v-if="entry.update"><StoryText :text="entry.update" /></p>
            <p v-if="entry.next">接下来：<StoryText :text="entry.next" /></p>
            <p v-if="!entry.update && !entry.next &&
                !preview.draft.events.some(event => event.present.includes(id))">这几天照常度过。</p>
          </section>
        </div>
      </template>
      <p v-if="error" role="alert">{{ error }}</p>
      <div class="court-switch-actions">
        <button type="button" @click="$emit('close')">取消</button>
        <button v-if="preview" type="button" data-week-confirm @click="$emit('apply')">确认推进</button>
        <button v-else-if="!loading" type="button" @click="$emit('retry')">再试一次</button>
      </div>
    </section>
  </div>
</template>
