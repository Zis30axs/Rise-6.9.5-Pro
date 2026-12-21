// @vitest-environment jsdom
import { createApp, h, nextTick, ref } from 'vue';
import { describe, expect, it } from 'vitest';
import StoryText from '../src/frontend/StoryText';
import { decodeReadingPreferences, dialogueInk, readingDefaults, readingFaces, readingKey, readingStyle, speakerKey } from '../src/frontend/reading-preferences';
import { dialogueInks } from '../src/frontend/dialogue-inks';
import { allResidentCast } from '../src/runtime/npc-cast';

describe('reading appearance', () => {
  it('keeps corrupt or untrusted preferences out of the presentation', () => {
    expect(decodeReadingPreferences('not json')).toEqual(readingDefaults());
    const prefs = decodeReadingPreferences(JSON.stringify({
      ink: 'url(no)', markdown: false, transparency: 105, voices: { 爱音: '#a45977', 旁白: 'var(--x)' },
    }));
    expect(prefs).toMatchObject({ ink: '', transparency: 100, markdown: false });
    expect(Object.keys(prefs.voices)).toEqual(['千早爱音']);
    expect(speakerKey('爱音')).toBe(speakerKey('千早爱音'));
    expect(speakerKey('我', '长崎素世')).toBe('长崎素世');
    expect(speakerKey('你的行动')).toBe('');
    expect(speakerKey('旁白')).toBe('');
  });

  it('keeps old ink settings and accepts only bounded typography values and known faces', () => {
    const p = decodeReadingPreferences(JSON.stringify({
      voices: { 小祥: '#334455' }, mode: 'constructor', narration: 'url(bad)', dialogue: '__proto__',
      leading: 999, tracking: -15, weight: 222,
    }));
    expect(p).toMatchObject({ mode: 'mixed', leading: 240, tracking: 0, weight: 400 });
    expect(readingFaces(p)).toEqual(['serif', 'screen']);
    expect(dialogueInk(p, '丰川祥子')).toBe('#334455');
    p.mode = 'custom';
    expect(readingFaces(p)).toEqual(['serif', 'screen']);
    p.narration = 'local';
    p.dialogue = 'pen';
    const saved = decodeReadingPreferences(JSON.stringify(p));
    expect(readingFaces(saved)).toEqual(['local', 'pen']);
    expect(readingStyle(saved)['--rs-leading']).toBe('2.4');
  });

  it('assigns fixed, distinct inks without populating user preferences', () => {
    const prefs = readingDefaults();
    for (const name of [...allResidentCast.map(person => person.name), '长崎素世', '丰川祥子', '弦卷心', '丰川清告']) {
      expect(dialogueInk(prefs, speakerKey(name)), name).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(new Set(dialogueInks.values()).size).toBe(dialogueInks.size);
    expect(dialogueInk(prefs, speakerKey('我', '长崎素世'))).toBe('#925014');
    expect(dialogueInk(prefs, speakerKey('小祥'))).toBe('#304fba');
    expect(dialogueInk(prefs, speakerKey('爱音'))).toBe('#b32d68');
    expect(speakerKey('沙陵')).toBe('山吹沙绫');
    expect(speakerKey('玲奈子')).toBe('甘织玲奈子');
    for (const label of ['旁白', '你的行动', '一位路人', '江户川乐器店']) {
      expect(dialogueInk(prefs, speakerKey(label))).toBe('');
    }
    expect(Object.keys(prefs.voices)).toHaveLength(0);
  });

  it('respects overrides saved under an alias and restores the chosen default', () => {
    const prefs = decodeReadingPreferences(JSON.stringify({ ink: '#102030', voices: { 艾玛: '#445566' } }));
    const key = speakerKey('樱羽艾玛');
    expect(dialogueInk(prefs, key)).toBe('#445566');
    delete prefs.voices[key];
    expect(dialogueInk(prefs, key)).toBe('#102030');
    prefs.ink = '';
    expect(dialogueInk(prefs, key)).toBe('#b03353');
  });

  it('renders formatting without inserting HTML, fetching images, or replacing source text', async () => {
    const prefs = ref(readingDefaults());
    prefs.value.ink = '#173760';
    prefs.value.voices['千早爱音'] = '#b33068';
    const text = '**今天**，*一起*去 ~~排练~~ `练习`。[听歌](https://example.org) ![封面](cover.png) <i>原样</i>';
    const wrap = document.createElement('div');
    const app = createApp({ render: () => h('div', ['爱音', '祥子', '', '你的行动'].map(speaker => h(StoryText, { text, speaker }))) });
    app.provide(readingKey, prefs);
    app.mount(wrap);
    try {
      const words = wrap.querySelectorAll<HTMLElement>('.story-words');
      expect(words[0].querySelector('strong')?.textContent).toBe('今天');
      expect(words[0].querySelector('em')?.textContent).toBe('一起');
      expect(words[0].querySelector('del')?.textContent).toBe('排练');
      expect(words[0].querySelector('code')?.textContent).toBe('练习');
      expect(wrap.querySelector('a,img,i')).toBeNull();
      expect(words[0].textContent).toContain('听歌 封面 <i>原样</i>');
      expect([...words].map(node => node.style.getPropertyValue('--voice-ink'))).toEqual(['#b33068', '#173760', '', '']);
      prefs.value.markdown = false;
      await nextTick();
      expect(words[0].textContent).toBe(text);
      expect(wrap.querySelector('strong,em,del,code')).toBeNull();
    } finally { app.unmount(); }
  });
});
