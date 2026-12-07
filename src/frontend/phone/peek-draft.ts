export type PeekLine = { speaker:'protagonist'|'npc'; text:string };
/** Generated lines are a proposal; peek_chat_append validates them again on commit. */
export function parsePeekDraft(raw:string, history:readonly {outgoing:boolean;text:string}[]=[]): PeekLine[] {
  let rows: unknown;
  try { rows=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')); } catch { throw Error('未能整理出这段对话，请重试。'); }
  if (!Array.isArray(rows) || rows.length<2 || rows.length>6 || rows.length%2) throw Error('对话需要一至三轮完整往来。');
  const lines = rows.map((row,i):PeekLine => {
    const speaker=i%2===0?'protagonist':'npc';
    const content = typeof row==='string' ? row : row && typeof row==='object' && Object.keys(row).length===2 && row.speaker===speaker ? row.text : undefined;
    if (typeof content!=='string' || !content.trim() || content.length>180 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(content)) throw Error('这段对话的发言顺序或内容不完整。');
    return {speaker,text:content.trim()};
  });
  // Only elide a whole exchange copied directly from the end of this same thread.
  // A repeated phrase elsewhere in the story is not evidence of a duplicate SMS.
  for(let count=lines.length;count>=2;count-=2){
    if(count>history.length)continue;
    const tail=history.slice(-count);
    if(lines.slice(0,count).every((l,i)=>l.text===tail[i].text && (l.speaker==='protagonist')===tail[i].outgoing)){
      if(count===lines.length)throw Error('这段对话已经在手机里了。');
      return lines.slice(count);
    }
  }
  return lines;
}
