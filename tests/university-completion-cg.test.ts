import { describe, expect, it } from 'vitest';
import { buildActivityReceipt } from '../src/frontend/activity-receipt';
import { universityCompletionCg } from '../src/frontend/university-completion-cg';
import { academicMajors } from '../src/runtime/academics';

describe('university completion art', () => {
  it('shares one distinct CG across the subjects of each major', () => {
    const majorImages = academicMajors.map(major => {
      const images = major.subjects.map(subject => universityCompletionCg(subject.id));
      expect(images[0]).toBeTruthy();
      expect(new Set(images).size).toBe(1);
      return images[0];
    });
    expect(new Set(majorImages).size).toBe(9);
    expect(universityCompletionCg('unknown-subject')).toBeUndefined();
  });

  it('preserves the receipt text and leaves regular receipts without an image', () => {
    const receipt = buildActivityReceipt({ title: '练习完成', minutes: 20 });
    const illustration = universityCompletionCg('music-composition');
    expect(illustration).toBeTruthy();
    expect(buildActivityReceipt({ title: '练习完成', minutes: 20, illustration })).toEqual({
      ...receipt, illustration,
    });
    expect(receipt).not.toHaveProperty('illustration');
  });
});
