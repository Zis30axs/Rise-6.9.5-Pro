import { describe, expect, it } from 'vitest';
import { academicMajors } from '../src/runtime/academics';
import { colorScheme, compoundGrowth, convertBase, evaluateExpression, majorAppFor, majorAppIds, majorIdForApp, tempoTable, textStats } from '../src/frontend/phone/major-tools';

describe('major phone apps', () => {
  it('gives every selectable major exactly one app, decided by the saved major alone', () => {
    const apps = academicMajors.map(major => majorAppFor(major.id));
    expect(apps.every(Boolean)).toBe(true);
    expect(new Set(apps).size).toBe(academicMajors.length);
    expect([...majorAppIds].sort()).toEqual([...apps].sort());
    for (const major of academicMajors) expect(majorIdForApp(majorAppFor(major.id)!)).toBe(major.id);
    expect(majorAppFor(null)).toBeNull();
    expect(majorAppFor('unknown')).toBeNull();
  });
  it('calculates without eval and reports bad input in Chinese', () => {
    expect(evaluateExpression('(1+2)*3')).toBe(9);
    expect(evaluateExpression('2^3^2')).toBe(512);
    expect(evaluateExpression('sqrt(16)+sin(30)')).toBe(4.5);
    expect(evaluateExpression('3×4÷2')).toBe(6);
    expect(() => evaluateExpression('1/0')).toThrow('不能除以零');
    expect(() => evaluateExpression('alert(1)')).toThrow('不认识的函数');
  });
  it('converts bases, builds colour schemes, grows money and counts text', () => {
    expect(convertBase('ff', 16)).toEqual({ bin: '11111111', oct: '377', dec: '255', hex: 'FF' });
    expect(() => convertBase('12', 2)).toThrow();
    expect(colorScheme('#ff0000')[1]!.colors).toEqual(['#FF0000', '#00FFFF']);
    expect(compoundGrowth(10000, 5, 2).total).toBe(11025);
    expect(textStats('你好，世界。\n\nhello')).toMatchObject({ han: 4, punctuation: 2, words: 1, paragraphs: 2 });
    expect(tempoTable(120).find(row => row.name === '四分音符')!.ms).toBe(500);
  });
});
