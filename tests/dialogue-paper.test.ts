// @vitest-environment jsdom
import { createApp, h, nextTick, ref } from 'vue';
import { expect, it } from 'vitest';
import WeekSkipDialog from '../src/frontend/WeekSkipDialog.vue';
import SoyoBassPractice from '../src/frontend/SoyoBassPractice.vue';
import { readingDefaults, readingKey } from '../src/frontend/reading-preferences';
import { createNewGameState } from '../src/runtime/model';
import { readWeekDraft, weekWindow } from '../src/runtime/week-skip';
import { PROTAGONISTS } from '../src/runtime/dual-protagonists';

it('housing dialogue and weekly dialogue follow live speaker overrides without changing the recap or receipts', async () => {
  const prefs = ref(readingDefaults());
  prefs.value.voices['长崎素世'] = '#107758';
  const window = weekWindow(createNewGameState());
  const at = window.fromMinute + 10;
  const raw = { stop:null,events:[{at,title:'乐谱',summary:'两人核对旧乐谱。',present:['soyo','sakiko'],
    dialogue:[{speaker:'soyo',text:'**找到**了。'}]}],viewpoints:Object.fromEntries(PROTAGONISTS.map(id=>[id,{next:'',update:''}]))};
  const preview = {window,end:at,draft:readWeekDraft(JSON.stringify(raw),window)};
  const root = document.createElement('div');
  const app = createApp({render:()=>h('div',[
    h(WeekSkipDialog,{preview,loading:false,error:''}),
    h(SoyoBassPractice,{entry:{line:'**找到**了。',phase:'intro'}}),
  ])});
  app.provide(readingKey,prefs);
  app.mount(root);
  try {
    const lines = Array.from(root.querySelectorAll<HTMLElement>('.dialogue-paper .rs-dialogue'));
    expect(lines).toHaveLength(2);
    expect(lines.map(line=>line.querySelector('strong')?.textContent)).toEqual(['找到','找到']);
    expect(lines.map(line=>line.style.getPropertyValue('--voice-ink'))).toEqual(['#107758','#107758']);
    prefs.value.markdown = false;
    prefs.value.voices['长崎素世'] = '#225588';
    await nextTick();
    expect(lines.every(line=>line.textContent?.includes('**找到**') && !line.querySelector('strong'))).toBe(true);
    expect(lines.every(line=>line.style.getPropertyValue('--voice-ink')==='#225588')).toBe(true);
    expect(root.querySelector('[data-week-confirm] .story-words, [data-practice-mode] .story-words')).toBeNull();
    expect(preview.draft.events[0].dialogue[0].text).toBe('**找到**了。');
  } finally { app.unmount(); }
});
