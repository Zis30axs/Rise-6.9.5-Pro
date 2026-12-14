import type { ParcelStockRecipient } from '../runtime/parcel-opening-state';

/** Canonical native autographs, not substitutions for the game's Chinese names. */
export const STUDENT_SIGNATURES: Readonly<Record<ParcelStockRecipient, string>> = Object.freeze({
  soyo: '長崎そよ',
  sakiko: '豊川祥子',
  emma: '桜羽エマ',
  renako: '甘織れな子',
});

export function studentSignatureText(ownerId: string | null | undefined, fallback: string): string {
  return ownerId && Object.hasOwn(STUDENT_SIGNATURES, ownerId)
    ? STUDENT_SIGNATURES[ownerId as ParcelStockRecipient] : fallback;
}

export const STUDENT_SIGNATURE_VIEWBOX = '0 0 450 106';

// Original pen geometry, including the distinctions between simplified and Japanese glyphs.
const writing: Readonly<Record<string, string>> = {
  '長':'M31 14Q52 8 82 9M31 14Q28 37 28 57M31 27L76 22M30 39L75 34M9 56Q50 49 93 48M31 55L27 92Q47 81 56 75M76 54Q69 68 61 68M46 59Q65 85 97 88',
  '崎':'M12 32L9 70L31 66L34 32M24 16L18 69M44 25Q66 20 89 21M66 7Q61 34 42 42M64 25Q77 35 82 40M35 49Q61 43 94 43M44 59L43 76M43 60L66 56L62 71L43 73M82 46Q83 72 77 92L63 82',
  '\u305d':'M24 14Q53 14 68 7Q59 28 24 46Q57 39 87 39Q55 46 47 62Q38 81 74 91',
  '\u3088':'M52 7Q51 32 58 62Q64 83 44 87Q24 89 27 77Q31 66 52 70Q69 71 88 86M56 36Q71 36 85 27',
  '豊':'M22 18L20 43M23 18L80 13L77 40L21 43M42 7L39 40M62 6L57 41M24 31Q51 27 77 26M9 49Q47 45 94 44M23 58L24 74L77 69L78 54L23 58M40 77L46 86M68 75Q62 86 56 88M10 93Q50 86 94 87',
  '川':'M22 20Q23 68 5 84M50 18L45 76M82 7Q76 63 81 91',
  '祥':'M18 7Q24 12 29 17M6 31L34 23Q31 42 6 60M23 49L19 92M26 45Q35 49 40 57M48 10L57 22M80 6Q76 17 68 24M40 33Q62 27 87 28M44 50L84 45M35 70Q63 62 95 63M65 31L61 93',
  '子':'M23 20Q51 16 75 13L47 38Q61 52 50 89L31 79M5 58Q40 49 96 47',
  '桜':'M6 34L38 29M24 7L21 94M22 37Q12 61 3 70M23 44L35 54M42 16L51 31M58 9L64 27M89 9Q85 22 75 31M35 51L96 45M62 36Q58 59 47 68Q75 72 91 87M79 49Q70 79 37 91',
  '羽':'M10 21L44 16Q41 80 38 91L23 81M12 37L25 46M6 69L34 52M56 20L88 14L82 91L66 80M56 35L68 44M53 66L77 52',
  '\u30a8':'M18 26Q55 19 86 20M51 24Q52 52 46 73M9 80Q49 70 97 73',
  '\u30de':'M9 28Q47 20 91 18Q74 44 48 66M28 53Q58 70 66 89',
  '甘':'M6 38Q50 30 94 30M28 9Q26 46 25 87L71 82L76 6M29 60L66 55',
  '織':'M29 8L12 36L28 33M38 21Q25 42 11 52L37 48M24 51L21 89M10 65L5 81M33 64L40 78M53 10L60 18M43 24L71 21M46 32L51 40M67 28L61 41M41 46L91 42M44 54L45 81L68 78L69 52L44 54M46 67L66 66M75 11Q71 59 84 84Q91 95 97 81M89 49Q78 76 65 88M84 18L91 27',
  '\u308c':'M8 35Q28 31 39 23Q26 47 11 77M34 8Q33 54 29 94M32 55Q52 32 67 30Q79 30 72 54Q60 80 72 85Q80 87 92 76',
  '\u306a':'M7 33Q25 31 48 22M32 7Q28 34 12 65M65 25Q79 28 90 38M67 52Q58 50 59 64Q64 89 48 89Q31 88 36 78Q43 69 59 73Q73 75 86 86',
};

export interface StudentSignatureStroke { d: string; width: number; transform: string }
export function studentSignaturePaths(signature: string): readonly StudentSignatureStroke[] {
  if (!Object.values(STUDENT_SIGNATURES).includes(signature)) return [];
  const step = signature.length === 5 ? 89 : 102;
  const x0 = (450 - step * signature.length) / 2;
  let seed = signature.charCodeAt(0);
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  return [...signature].map((char, i) => ({
    d: writing[char]!, width: 4.6 + random(),
    transform: `translate(${x0 + step * i + 4} ${random() * 7}) skewX(-6) rotate(${(random() - .5) * 5} 50 50) scale(${step / 100} .97)`,
  }));
}
