// Future specialty illustrations are keyed to successful room activities.
const schoolCgs: Readonly<Partial<Record<string, string>>> = {};
export const schoolCompletionCg = (interactionId: string) => schoolCgs[interactionId];

import { academicMajors } from '../runtime/academics';
import type { AcademicGain } from './types';
import art0 from '../../assets/story-cg/university/computer-science.webp?inline';
import art1 from '../../assets/story-cg/university/mathematics.webp?inline';
import art2 from '../../assets/story-cg/university/biology.webp?inline';
import art3 from '../../assets/story-cg/university/psychology.webp?inline';
import art4 from '../../assets/story-cg/university/economics.webp?inline';
import art5 from '../../assets/story-cg/university/law.webp?inline';
import art6 from '../../assets/story-cg/university/chinese-literature.webp?inline';
import art7 from '../../assets/story-cg/university/design.webp?inline';
import art8 from '../../assets/story-cg/university/music.webp?inline';

const artByMajor = new Map<string, string>([
  ['computer-science', art0],
  ['mathematics', art1],
  ['biology', art2],
  ['psychology', art3],
  ['economics', art4],
  ['law', art5],
  ['chinese-literature', art6],
  ['design', art7],
  ['music', art8],
]);

export function universityCompletionCg(subjectId: AcademicGain['subjectId']): string | undefined {
  const major = academicMajors.find(row => row.subjects.some(subject => subject.id === subjectId));
  return major ? artByMajor.get(major.id) : undefined;
}
