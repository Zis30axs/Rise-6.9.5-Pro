import { describe, expect, it } from 'vitest';
import { isUnidentifiedNovelSpeaker, novelPortraitFocus, resolveNovelStageSlots, resolveNovelReadingStage, novelStageCapacity } from '../src/frontend/novel-portrait-focus';

const recognized = (speaker: string) => ['甘织玲奈子', '樱羽艾玛', '素世'].includes(speaker);
const beats = [
  { speaker: '甘织玲奈子', emotion: '开心', text: '早上好。' },
  { speaker: '群众', emotion: '生气', text: '那是什么？' },
  { speaker: '观众', emotion: '惊讶', text: '哇！' },
  { speaker: '樱羽艾玛', emotion: '害羞', text: '你好。' },
  { speaker: '未知声音', emotion: '严肃', text: '有人吗？' },
  { speaker: '素世', emotion: '安心', text: '没事。' },
];

describe('crowd dialogue portrait hold', () => {
  it('recognizes anonymous labels without creating visual identities', () => {
    for (const name of ['群众', '路人', '观众们', '陌生人', '人群里的声音', '路人甲', '未知声音']) {
      expect(isUnidentifiedNovelSpeaker(name)).toBe(true);
    }
    expect(isUnidentifiedNovelSpeaker('甘织玲奈子')).toBe(false);
  });
  it('keeps last actual sprite and its emotion, dimmed, while crowd speaks', () => {
    expect(novelPortraitFocus(beats, 1, '素世', recognized)).toEqual({ speaker: '甘织玲奈子', emotion: '开心', dimmed: true });
    expect(novelPortraitFocus(beats, 2, '素世', recognized)).toEqual({ speaker: '甘织玲奈子', emotion: '开心', dimmed: true });
    expect(novelPortraitFocus(beats, 4, '素世', recognized)).toEqual({ speaker: '樱羽艾玛', emotion: '害羞', dimmed: true });
  });
  it('restores normal brightness for recognized speakers and supports rewind', () => {
    expect(novelPortraitFocus(beats, 3, '素世', recognized)).toEqual({ speaker: '樱羽艾玛', emotion: '害羞', dimmed: false });
    expect(novelPortraitFocus(beats, 5, '素世', recognized)).toEqual({ speaker: '素世', emotion: '安心', dimmed: false });
    expect(novelPortraitFocus(beats, 1, '素世', recognized).speaker).toBe('甘织玲奈子');
  });
  it('uses a dimmed protagonist when the first line is unidentified', () => {
    expect(novelPortraitFocus([{ speaker: '群众', emotion: '惊讶', text: '啊？' }], 0, '素世', recognized))
      .toEqual({ speaker: '素世', emotion: '平静', dimmed: true });
  });
  it('does not invent a portrait for unknown named speakers', () => {
    expect(novelPortraitFocus([{ speaker: '素世', emotion: '开心', text: '好。' }, { speaker: '不在目录的人', emotion: '平静', text: '嗯。' }], 1, '素世', recognized))
      .toEqual({ speaker: '素世', emotion: '开心', dimmed: true });
  });
});

describe('stable multi-character stage slots', () => {
  it('preserves slot order and only highlights the current recognized speaker', () => {
    expect(resolveNovelStageSlots(beats, 3, '素世', recognized)).toEqual([
      { speaker: '甘织玲奈子', emotion: '开心', speaking: false },
      { speaker: '樱羽艾玛', emotion: '害羞', speaking: true },
    ]);
    expect(resolveNovelStageSlots(beats, 4, '素世', recognized).every(slot => !slot.speaking)).toBe(true);
    expect(resolveNovelStageSlots(beats, 1, '素世', recognized)).toEqual([
      { speaker: '甘织玲奈子', emotion: '开心', speaking: false },
    ]);
  });

  it('evicts the least recently seen non-protagonist and updates the existing slot', () => {
    const dialogue = [
      { speaker: '素世', emotion: '平静', text: '你好。' },
      ...beats.slice(0, 4),
      { speaker: '樱羽艾玛', emotion: '开心', text: '又见面了。' },
      { speaker: '甘织玲奈子', emotion: '安心', text: '嗯。' },
    ];
    expect(resolveNovelStageSlots(dialogue, 5, '素世', recognized)).toEqual([
      { speaker: '素世', emotion: '平静', speaking: false },
      { speaker: '樱羽艾玛', emotion: '开心', speaking: true },
    ]);
    expect(resolveNovelStageSlots(dialogue, 6, '素世', recognized)).toEqual([
      { speaker: '素世', emotion: '平静', speaking: false },
      { speaker: '甘织玲奈子', emotion: '安心', speaking: true },
    ]);
    expect(resolveNovelStageSlots(dialogue, 6, '素世', recognized, 3)).toEqual([
      { speaker: '素世', emotion: '平静', speaking: false },
      { speaker: '甘织玲奈子', emotion: '安心', speaking: true },
      { speaker: '樱羽艾玛', emotion: '开心', speaking: false },
    ]);
  });

  it('keeps single-person behavior and never invents future or anonymous speakers', () => {
    expect(resolveNovelStageSlots(beats, 4, '素世', recognized, 1)).toEqual([
      { speaker: '樱羽艾玛', emotion: '害羞', speaking: false },
    ]);
    expect(resolveNovelStageSlots(beats.slice(1), 0, '素世', recognized)).toEqual([
      { speaker: '素世', emotion: '平静', speaking: false },
    ]);
  });
});

describe('reader stage boundaries', () => {
  const canon = (speaker: string, viewpoint: string) => ({'我':viewpoint,'素世':'长崎素世','玲奈子':'甘织玲奈子'} as Record<string,string>)[speaker] ?? speaker;
  const canRender = (speaker: string) => ['长崎素世','甘织玲奈子','樱羽艾玛','丰川祥子'].includes(speaker);
  const row = (speaker: string, entryId='a', viewpoint='长崎素世', emotion='平静') => ({speaker,entryId,viewpoint,emotion,text:'台词'});
  const stageRows = [
    row('玲奈子','a','长崎素世','开心'), row('素世'), row('甘织玲奈子','a','长崎素世','害羞'),
    row('旁白'), row('群众'), row('丰川祥子','a','丰川祥子'), row('樱羽艾玛','a','长崎素世'), row('素世','b'),
  ];
  it('deduplicates aliases, preserves order, dims narration, and rewinds without future speakers', () => {
    expect(resolveNovelReadingStage(stageRows,2,canRender,canon)?.slots).toEqual([
      {speaker:'甘织玲奈子',emotion:'害羞',speaking:true},{speaker:'长崎素世',emotion:'平静',speaking:false},
    ]);
    expect(resolveNovelReadingStage(stageRows,3,canRender,canon)?.slots.every(s=>!s.speaking)).toBe(true);
    expect(resolveNovelReadingStage(stageRows,4,canRender,canon)?.slots.every(s=>!s.speaking)).toBe(true);
    expect(resolveNovelReadingStage(stageRows,0,canRender,canon)?.slots.map(s=>s.speaker)).toEqual(['甘织玲奈子']);
  });
  it('does not carry characters across entries or viewpoint cuts', () => {
    for(const [cursor,speaker] of [[5,'丰川祥子'],[6,'樱羽艾玛'],[7,'长崎素世']] as const) {
      expect(resolveNovelReadingStage(stageRows,cursor,canRender,canon)?.slots.map(s=>s.speaker)).toEqual([speaker]);
    }
  });
  it('uses two slots in phones, three on wide desktops and one in short landscape', () => {
    expect(novelStageCapacity(320,568)).toBe(2);
    expect(novelStageCapacity(390,844)).toBe(2);
    expect(novelStageCapacity(1440,900)).toBe(3);
    expect(novelStageCapacity(844,390)).toBe(1);
  });
});
