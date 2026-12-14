import postcard from '../../../assets/parcel-opening/postcard.webp?inline';
export { protagonistPhotos as parcelPortraits } from '../protagonist-photos';

const facultyArt = import.meta.glob<string>('../../../assets/story-cg/academic-selection/*.webp',
  { eager: true, query: '?inline', import: 'default' });

export { postcard };
export function parcelFacultyArt(majorId: string): string {
  return facultyArt[`../../../assets/story-cg/academic-selection/${majorId}.webp`] || '';
}
