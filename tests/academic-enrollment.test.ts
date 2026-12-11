import { describe, expect, it } from 'vitest';
import { academicMajors } from '../src/runtime/academics';
import { enrollmentPreview, facultyPresentation } from '../src/frontend/academic-enrollment';
import { majorAppFor } from '../src/frontend/phone/major-tools';

describe('academic enrollment catalog', () => {
  it('previews all nine faculties using live course, campus, app and job catalogs', () => {
    expect(Object.keys(facultyPresentation).sort()).toEqual(academicMajors.map(row=>row.id).sort());
    for (const major of academicMajors) {
      const preview = enrollmentPreview(major.id, {day:1,hour:12,minute:0})!;
      expect(preview.major).toBe(major);
      expect(preview.faculty.major).toBe(major.id);
      expect(preview.app).toBe(majorAppFor(major.id));
      expect(preview.jobs.length,major.id).toBeGreaterThan(0);
      expect(preview.jobs.every(job=>job.payout>0 && job.minutes>0)).toBe(true);
      expect(preview.presentation.icon).toBeTruthy();
    }
    expect(enrollmentPreview('', {day:1,hour:12,minute:0})).toBeNull();
  });
});
