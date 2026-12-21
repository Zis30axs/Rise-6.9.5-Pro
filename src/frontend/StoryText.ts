import { computed, defineComponent, h, inject, type VNodeChild } from 'vue';
import { Lexer, type MarkedToken, type Token } from 'marked';
import { dialogueInk, readingKey, speakerKey } from './reading-preferences';

// Render only phrasing content: the next-line control is itself a button.
// No raw HTML, clickable links, remote media, user-supplied attributes or styles.
function storyNodes(tokens: Token[], depth = 0): VNodeChild[] {
  const children = (nested: Token[]) => storyNodes(nested, depth + 1);
  return tokens.map(raw => {
    const t = raw as MarkedToken;
    if (depth > 16) return t.raw;
    switch (t.type) {
      case 'em': case 'strong': case 'del': return h(t.type, children(t.tokens));
      case 'text': return t.tokens ? children(t.tokens) : t.text;
      case 'escape': return t.text;
      case 'paragraph': return children(t.tokens);
      case 'space': return t.raw;
      case 'br': return h('br');
      case 'hr': return h('span', { class: 'story-md-rule', role: 'separator' });
      case 'code': case 'codespan': return h('code', t.text);
      case 'heading': return h('strong', { class: 'story-md-heading' }, children(t.tokens));
      case 'blockquote': return h('span', { class: 'story-md-quote' }, children(t.tokens));
      case 'list': return t.items.map((item, i) => h('span', { class: 'story-md-item' }, [
        t.ordered ? String(Number(t.start) + i) + '. ' : '• ', ...children(item.tokens),
      ]));
      case 'checkbox': return t.checked ? '☑ ' : '☐ ';
      case 'link': return h('span', { class: 'story-md-link' }, children(t.tokens));
      case 'image': return t.text || t.raw;
      default: return t.raw;
    }
  });
}

export function storyMarkup(text: string): string | VNodeChild[] {
  if (!/[*_~`#>\[\\]|^\s*(?:[-+]|\d+[.)])\s/m.test(text)) return text;
  try { return storyNodes(Lexer.lex(text, { gfm: true, breaks: true })); }
  catch { return text; }
}

export default defineComponent({
  name: 'StoryText',
  props: { text: { type: String, required: true }, speaker: String, viewpoint: String },
  setup(props) {
    const prefs = inject(readingKey, null);
    const name = computed(() => speakerKey(props.speaker ?? '', props.viewpoint));
    const content = computed(() => prefs?.value.markdown ? storyMarkup(props.text) : props.text);
    return () => {
      const color = prefs ? dialogueInk(prefs.value, name.value) : '';
      // Distinguish light inks so they can be used on the blue background without extra contrast.
      const rgb = parseInt(color.slice(1), 16);
      const light = (rgb >> 16) * .299 + ((rgb >> 8) & 255) * .587 + (rgb & 255) * .114 > 150;
      return h('span', { class: ['story-words', name.value ? 'rs-dialogue' : 'rs-narration', { 'ink-light': light }], style: color ? { '--voice-ink': color } : undefined }, content.value);
    };
  },
});
