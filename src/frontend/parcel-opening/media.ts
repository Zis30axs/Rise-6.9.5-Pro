import soyo from '../../../assets/map-avatars/soyo.webp?inline';
import sakiko from '../../../assets/parcel-opening/sakiko.webp?inline';
import emma from '../../../assets/parcel-opening/emma.webp?inline';
import renako from '../../../assets/parcel-opening/renako.webp?inline';
import postcard from '../../../assets/parcel-opening/postcard.webp?inline';

const facultyArt = import.meta.glob<string>('../../../assets/story-cg/academic-selection/*.webp',
  { eager: true, query: '?inline', import: 'default' });

export const parcelPortraits = { soyo, sakiko, emma, renako };
export { postcard };
export function parcelFacultyArt(majorId: string): string {
  return facultyArt[`../../../assets/story-cg/academic-selection/${majorId}.webp`] || '';
}
