/** Shared machine-readable envelope; narrative language is independent of the protocol. */
export const MANDATORY_STORY_TAG_CONTRACT = [
  '【输出格式】回复以 <story> 开始，正文放在 <story>...</story> 内。按玩家要求、叙事预设及人物语境选择语言；标签名、JSON 字段、ID 和枚举值保持原样。预设决定文风，输出结构以本协议为准。',
  '正文结束后，按本轮实际事件及对应协议追加数据标签，每类至多一次。新短信使用 <phone_messages>JSON数组</phone_messages>；实际行动使用 <world_actions>JSON数组</world_actions>；其他数据按本轮提供的对应协议输出。无相关事件时省略相应标签。',
  '【人物手账】角色确有记录意愿时追加 <notebook_pages>[{"personId":"人物ID","title":"标题","text":"手账正文","weather":"晴朗","mood":"平静","paperStyle":"lined","side":"right","items":[{"type":"sticker","presetId":"素材ID","side":"right","x":76,"y":28,"rotate":-6,"scale":0.95}]}]</notebook_pages>。标题和正文使用简体中文，标题2–24字、正文80–360字，简洁记录；每轮最多两页、每人一页；可选 fontStyle、inkColor、titleMark、dateCircled、coverStyle、charmId 和最多10项装饰，使用可用素材ID；祥子可用 anthropic-serif。内容限本人所知与真实经历，手账不写入小说正文。',
].join('\n');

const OTHER_SIDE_TAG_CONTRACT = '【旁线】仅 otherSideOpportunity.allowed=true 且确有事件时输出 <otherside>[{"protagonists":["sakiko"],"text":"旁线剧情","locationId":"地点ID","variables":{"sakiko":{"morale":-2}},"npcs":[{"id":"人物ID","status":"状态"}],"messages":[{"from":"sakiko","to":"soyo","text":"短信"}]}]</otherside>。protagonists、text 必填，其他字段按实际影响添加。按授权分组，同场主角共用一项，异地交流走 messages，NPC 仅取同场候选。重大国策仅在对应旁线成立时使用 strategy_major。有旁线后才可追加 <story_continue>当前主角后续正文</story_continue>。';

const PHONE_ONLY_KINDS = new Set(['phone_reply', 'npc_phone_reply', 'band_invitation_reply', 'autonomous_sms']);

/** The envelope is applied once. Dedicated phone tasks keep their own format. */
export function applyMandatoryStoryTagContract(
  systemPrompt: string,
  userPrompt: string,
  taskKind?: string,
  features: { otherSide?: boolean } = {},
): { systemPrompt: string; userPrompt: string } {
  if (taskKind && PHONE_ONLY_KINDS.has(taskKind)) return { systemPrompt, userPrompt };
  // Introduction and manual notebook tasks already define their own output tags.
  const contract = taskKind === 'contact_introduction' || taskKind === 'notebook_compose'
    ? '【输出格式】按本任务指定的标签结构回复；自然语言遵循玩家要求，标签名、字段、ID 和枚举值保持原样。'
    : MANDATORY_STORY_TAG_CONTRACT + (features.otherSide ? '\n' + OTHER_SIDE_TAG_CONTRACT : '');
  return { systemPrompt: contract + '\n\n' + systemPrompt, userPrompt };
}
