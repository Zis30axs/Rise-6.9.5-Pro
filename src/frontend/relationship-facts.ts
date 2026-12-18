export const groupLabels = {
  family: '至亲家庭', campus: '学园同窗', mujica: 'Ave Mujica', crychic: 'CRYCHIC',
  mygo: 'MyGO!!!!!', poppin: 'Poppin’Party', sumimi: 'sumimi', legal: '事务伙伴', social: '日常往来',
} as const;
export type RelationGroup = keyof typeof groupLabels;
export type IdentityMeshGroup = 'all' | RelationGroup;

/** Canon cross-links between surrounding characters to form a true interconnected mesh */
export const scoredBonds: Array<{
  a: string;
  b: string;
  label: string;
  affinity: number;
  group: RelationGroup;
}> = [
  { a: 'sakiko', b: 'soyo', label: '旧乐队心结', affinity: 68, group: 'crychic' },
  { a: 'sakiko', b: 'bang-uika', label: '星光与共犯', affinity: 82, group: 'mujica' },
  { a: 'sakiko', b: 'bang-umiri', label: '剧场低音统合', affinity: 64, group: 'mujica' },
  { a: 'sakiko', b: 'bang-nyamu', label: '舞台博弈', affinity: 52, group: 'mujica' },
  { a: 'sakiko', b: 'bang-tomori', label: '春日影旧约', affinity: 75, group: 'crychic' },
  { a: 'soyo', b: 'bang-tomori', label: 'MyGO!!!!! 守护', affinity: 80, group: 'crychic' },
  { a: 'soyo', b: 'bang-taki', label: '节奏组同伴', affinity: 72, group: 'crychic' },
  { a: 'soyo', b: 'bang-anon', label: 'MyGO!!!!! 搭档', affinity: 74, group: 'crychic' },
  { a: 'bang-tomori', b: 'bang-taki', label: '词曲与鼓点', affinity: 84, group: 'crychic' },
  { a: 'bang-tomori', b: 'bang-anon', label: '迷途同行', affinity: 82, group: 'crychic' },
  { a: 'bang-umiri', b: 'bang-taki', label: '同班知己', affinity: 74, group: 'mujica' },
  { a: 'bang-umiri', b: 'bang-nyamu', label: 'Ave Mujica 节奏组', affinity: 58, group: 'mujica' },
  { a: 'bang-uika', b: 'bang-tomori', label: '星空与诗句', affinity: 66, group: 'crychic' },
  { a: 'emma', b: 'majo-sherry', label: '事务所黄金搭档', affinity: 88, group: 'legal' },
  { a: 'emma', b: 'majo-yuki', label: '合租伙伴 · 牢屋敷旧友', affinity: 84, group: 'campus' },
  { a: 'renako', b: 'watanare-haruna', label: '甘织家亲姐妹', affinity: 90, group: 'family' },
  { a: 'renako', b: 'watanare-mai', label: '芦谷闪耀羁绊', affinity: 86, group: 'campus' },
  { a: 'renako', b: 'watanare-ajisai', label: '温柔治愈同伴', affinity: 84, group: 'campus' },
  { a: 'watanare-haruna', b: 'watanare-seira', label: '月之森高一同窗', affinity: 78, group: 'campus' },
  { a: 'poppin-kasumi', b: 'poppin-arisa', label: '公开恋人 · 流星堂半同居', affinity: 96, group: 'poppin' }
];

// Named pairs from the resident profiles. These record a relationship without assigning it a score.
export const personalBonds: readonly [string, string, string, RelationGroup][] = [
  ['soyo', 'nagasaki-mother', '母女', 'family'],
  ['sakiko', 'toyokawa-kiyoaki', '父女', 'family'],
  ['sakiko', 'toyokawa-mizuho', '母女', 'family'],
  ['sakiko', 'toyokawa-sadaharu', '外祖父与外孙女', 'family'],
  ['toyokawa-kiyoaki', 'toyokawa-mizuho', '分居的夫妻', 'family'],
  ['toyokawa-sadaharu', 'toyokawa-mizuho', '父女', 'family'],
  ['toyokawa-sadaharu', 'toyokawa-kiyoaki', '岳父与女婿', 'family'],
  ['soyo', 'bang-mutsumi', '月之森旧同窗', 'campus'],
  ['bang-anon', 'bang-tomori', '高中同班同学', 'campus'],
  ['bang-uika', 'bang-umiri', '高中同班同学', 'campus'],
  ['bang-uika', 'bang-taki', '高中同班同学', 'campus'],
  ['bang-umiri', 'bang-taki', '高中同班同学', 'campus'],
  ['bang-marina', 'bang-taki', 'RiNG 同事', 'social'],
  ['poppin-kasumi', 'toyama-asuka', '户山家姐妹', 'family'],
  ['sumimi-mana', 'bang-uika', 'sumimi 搭档', 'sumimi'],
  ['poppin-tae', 'bang-anon', '在琴行相识', 'social'],
  ['renako', 'watanare-miyoko', '母女', 'family'],
  ['watanare-haruna', 'watanare-miyoko', '母女', 'family'],
  ['watanare-mai', 'watanare-rene', '母女', 'family'],
  ['watanare-mai', 'watanare-hitoe', '管家与雇主', 'social'],
  ['watanare-mai', 'watanare-satsuki', '儿时好友与竞争对手', 'campus'],
  ['watanare-mai', 'watanare-lucie', '儿时好友 · 曾有婚约', 'social'],
  ['watanare-satsuki', 'watanare-lucie', '儿时好友', 'social'],
  ['watanare-youko', 'watanare-lucie', '来日期间相识', 'social'],
  ['watanare-satsuki', 'watanare-koto-mother', '母女', 'family'],
  ['watanare-ajisai', 'watanare-hiroki', '姐弟', 'family'],
  ['watanare-ajisai', 'watanare-kippei', '姐弟', 'family'],
  ['watanare-hiroki', 'watanare-kippei', '兄弟', 'family'],
  ['watanare-kaho', 'watanare-seira', 'Cosplay 前后辈', 'social'],
  ['watanare-chizuru', 'watanare-satsuki', '学业对手', 'campus'],
  ['watanare-miki', 'watanare-kaho', '球技大会相识', 'campus'],
  ['majo-hiro', 'majo-yuki', '中学旧友', 'campus'],
  ['majo-anan', 'majo-noa', '室友与创作伙伴', 'social'],
  ['majo-anan', 'majo-milia', '合租室友', 'social'],
  ['majo-noa', 'majo-milia', '合租室友', 'social'],
  ['majo-leia', 'majo-milia', '旧室友', 'social'],
  ['majo-margo', 'majo-nanoka', '旧室友', 'social'],
  ['majo-margo', 'majo-meruru', '牢屋敷旧识', 'social'],
  ['majo-nanoka', 'majo-honoka', '姐妹 · 同住', 'family'],
  ['majo-arisa', 'majo-sherry', '旧室友', 'social'],
  ['majo-sherry', 'majo-hanna', '好友 · 合租室友', 'social'],
  ['majo-hanna', 'majo-koko', '旧室友', 'social'],
  ['majo-meruru', 'majo-yuki', '牢屋敷旧识', 'social'],
];
