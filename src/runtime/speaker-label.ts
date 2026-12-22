// External chat logs can use a different spelling from the Chinese cast list.
// Match complete labels only. IDs and ordinary narration pass through unchanged.
const importedNames = new Map<string, string>([
  ['長崎\u305d\u3088', '长崎素世'],
  ['弦巻\u3053\u3053\u308d', '弦卷心'],
  ['倉田\u307e\u3057\u308d', '仓田真白'],
  ['純田\u307e\u306a', '纯田真奈'],
  ['纯田\u307e\u306a', '纯田真奈'],
  ['月島\u307e\u308a\u306a', '月岛麻里奈'],
  ['花園\u305f\u3048', '花园多惠'],
  ['\u305f\u3048', '花园多惠'],
  ['牛込\u308a\u307f', '牛込里美'],
  ['\u308a\u307f', '牛込里美'],
  ['市\u30f6谷有咲', '市谷有咲'],
  ['戸山明日香', '户山明日香'],
]);

export function speakerLabel(value: string): string {
  const name = value.trim();
  return importedNames.get(name) ?? name;
}
