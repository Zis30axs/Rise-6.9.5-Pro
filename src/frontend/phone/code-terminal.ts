/** Pure helpers behind the computer-science terminal app. No world state, no model calls. */

export const effortLevels = ['low', 'medium', 'high', 'xhigh', 'max'] as const;
export type EffortLevel = (typeof effortLevels)[number];

/** Seconds for one turn of the mascot at each effort level. */
export const effortSpin: Record<EffortLevel, number> = { low: 6, medium: 4.5, high: 3, xhigh: 2, max: 1.2 };

export function nextEffort(level: EffortLevel, step = 1): EffortLevel {
  const i = effortLevels.indexOf(level);
  return effortLevels[(i + step + effortLevels.length) % effortLevels.length]!;
}

export function parseEffort(word: string): EffortLevel | null {
  const text = word.trim().toLowerCase();
  return (effortLevels as readonly string[]).includes(text) ? (text as EffortLevel) : null;
}

export const terminalCommands = [
  { name: 'help', aliases: ['帮助'], usage: '/help', summary: '列出全部命令' },
  { name: 'major', aliases: ['专业'], usage: '/major', summary: '主修介绍' },
  { name: 'schedule', aliases: ['课表'], usage: '/schedule', summary: '本周课表' },
  { name: 'progress', aliases: ['进度'], usage: '/progress', summary: '课程进度' },
  { name: 'base', aliases: ['进制'], usage: '/base <数> [2|8|10|16]', summary: '进制转换，如 /base ff 16' },
  { name: 'job', aliases: ['兼职'], usage: '/job', summary: '专业兼职' },
  { name: 'effort', aliases: ['档位'], usage: '/effort [low|medium|high|xhigh|max]', summary: '思考档位 low 到 max' },
  { name: 'clear', aliases: ['清屏'], usage: '/clear', summary: '清空屏幕' },
] as const;
export type TerminalCommand = (typeof terminalCommands)[number]['name'];

/** Commands whose name or alias starts with what was typed after the slash. */
export function completeCommand(input: string): (typeof terminalCommands)[number][] {
  if (!input.startsWith('/') || /\s/.test(input)) return [];
  const head = input.slice(1).toLowerCase();
  return terminalCommands.filter(c => c.name.startsWith(head) || (c.aliases as readonly string[]).some(a => a.startsWith(head)));
}

export type ParsedLine =
  | { kind: 'empty' }
  | { kind: 'text'; text: string }
  | { kind: 'command'; name: TerminalCommand; args: string[] }
  | { kind: 'unknown'; word: string };

/** Reads one prompt line. A unique prefix such as "/sch" runs that command. */
export function parseTerminalLine(line: string): ParsedLine {
  const text = line.trim();
  if (!text) return { kind: 'empty' };
  if (!text.startsWith('/')) return { kind: 'text', text };
  const [word = '', ...args] = text.slice(1).split(/\s+/);
  const key = word.toLowerCase();
  const exact = terminalCommands.find(c => c.name === key || (c.aliases as readonly string[]).includes(key));
  if (exact) return { kind: 'command', name: exact.name, args };
  const matches = key ? terminalCommands.filter(c => c.name.startsWith(key)) : [];
  if (matches.length === 1) return { kind: 'command', name: matches[0]!.name, args };
  return { kind: 'unknown', word };
}

/** A block bar such as ████░░░░░░ for a 0–100 percentage. */
export function blockBar(percent: number, width = 10): string {
  const filled = Math.max(0, Math.min(width, Math.round(percent / 100 * width)));
  return '█'.repeat(filled) + '░'.repeat(width - filled);
}
