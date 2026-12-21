// @vitest-environment jsdom
import { createApp, h, nextTick, ref } from 'vue';
import { describe, expect, it } from 'vitest';
import StoryText from '../src/frontend/StoryText';
import { decodeReadingPreferences, readingDefaults, readingKey, speakerKey } from '../src/frontend/reading-preferences';

describe('reading appearance', () => {
  it('keeps corrupt or untrusted preferences out of the presentation', () => {
    expect(decodeReadingPreferences('not json')).toEqual(readingDefaults());
    const prefs = decodeReadingPreferences(JSON.stringify({
      ink: 'url(no)', markdown: false, transparency: 105, voices: { 爱音: '#a45977', 旁白: 'var(--x)' },
    }));
    expect(prefs).toMatchObject({ ink: '', transparency: 100, markdown: false });
    expect(Object.keys(prefs.voices)).toEqual(['爱音']);
    expect(speakerKey('爱音')).toBe(speakerKey('千早爱音'));
    expect(speakerKey('我', '长崎素世')).toBe('长崎素世');
    expect(speakerKey('你的行动')).toBe('');
    expect(speakerKey('旁白')).toBe('');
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
