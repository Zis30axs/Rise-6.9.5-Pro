// External chat logs and dialogue lines can use Japanese native forms alongside the Chinese cast list.
// Match complete labels only. IDs and ordinary narration pass through unchanged.
const importedNames = new Map<string, string>([
  ['長崎そよ', '长崎素世'],
  ['長崎 そよ', '长崎素世'],
  ['そよ', '长崎素世'],
  ['桜羽エマ', '樱羽艾玛'],
  ['桜羽 エマ', '樱羽艾玛'],
  ['甘織れな子', '甘织玲奈子'],
  ['甘織 れな子', '甘织玲奈子'],
  ['祐天寺にゃむ', '祐天寺若麦'],
  ['祐天寺 にゃむ', '祐天寺若麦'],
  ['にゃむ', '祐天寺若麦'],
  ['にゃむち', '祐天寺若麦'],
  ['弦巻こころ', '弦卷心'],
  ['倉田ましろ', '仓田真白'],
  ['純田まな', '纯田真奈'],
  ['纯田まな', '纯田真奈'],
  ['月島まりな', '月岛麻里奈'],
  ['花園たえ', '花园多惠'],
  ['たえ', '花园多惠'],
  ['牛込りみ', '牛込里美'],
  ['りみ', '牛込里美'],
  ['市ヶ谷有咲', '市谷有咲'],
  ['戸山明日香', '户山明日香'],
]);

export function speakerLabel(value: string): string {
  const name = value.trim();
  return importedNames.get(name) ?? name;
}
