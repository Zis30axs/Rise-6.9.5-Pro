import { describe, expect, it } from 'vitest';
import { academicMajors } from '../src/runtime/academics';
import { enrollmentMajor, enrollmentStyles } from '../src/frontend/academic-enrollment';
import { majorApps } from '../src/frontend/phone/major-tools';
import { locationServiceCatalog } from '../src/runtime/location-services';
describe('academic enrollment preview', () => {
  it('covers the complete nine-major roster with real buildings, apps, and paid job requirements', () => {
    expect(Object.keys(enrollmentStyles).sort()).toEqual(academicMajors.map(row=>row.id).sort());
    for (const major of academicMajors) {
      const row = enrollmentMajor(major.id)!;
      expect(row).toBeTruthy();
      expect(row.major.subjects).toHaveLength(3);
      expect(row.building.major).toBe(major.id);
      expect(row.app).toBe(majorApps[major.id as keyof typeof majorApps]);
      const jobs = locationServiceCatalog.filter(s=>s.majorId===major.id && (s.payout ?? 0)>0);
      expect(row.jobs.map(job=>job.id)).toEqual(jobs.map(job=>job.id));
      expect(row.jobs.length).toBeGreaterThan(0);
    }
    expect(enrollmentMajor('missing')).toBeNull();
  });
});
