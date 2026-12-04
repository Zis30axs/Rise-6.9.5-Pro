import { describe, expect, it } from 'vitest';
import { blockBar, completeCommand, nextEffort, parseEffort, parseTerminalLine } from '../src/frontend/phone/code-terminal';

describe('computer-science terminal app', () => {
  it('reads slash commands, Chinese aliases and unique prefixes', () => {
    expect(parseTerminalLine('  ')).toEqual({ kind: 'empty' });
    expect(parseTerminalLine('hello')).toEqual({ kind: 'text', text: 'hello' });
    expect(parseTerminalLine('/base ff 16')).toEqual({ kind: 'command', name: 'base', args: ['ff', '16'] });
    expect(parseTerminalLine('/课表')).toEqual({ kind: 'command', name: 'schedule', args: [] });
    expect(parseTerminalLine('/sch')).toEqual({ kind: 'command', name: 'schedule', args: [] });
    expect(parseTerminalLine('/nope')).toEqual({ kind: 'unknown', word: 'nope' });
    expect(completeCommand('/p').map(c => c.name)).toEqual(['progress']);
    expect(completeCommand('/base ff')).toEqual([]);
  });
  it('cycles effort levels and draws block bars', () => {
    expect(nextEffort('max')).toBe('low');
    expect(nextEffort('high')).toBe('xhigh');
    expect(parseEffort('XHigh')).toBe('xhigh');
    expect(parseEffort('ultra')).toBeNull();
    expect(blockBar(42)).toBe('████░░░░░░');
    expect(blockBar(150, 4)).toBe('████');
  });
});
