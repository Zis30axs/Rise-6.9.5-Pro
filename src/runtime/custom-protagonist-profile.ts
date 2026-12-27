/**
 * Chat-local snapshot of the player's persona. A display name, description or
 * avatar path is presentation data, never a new identity or a rule override.
 */
export interface CustomProtagonistProfile {
  name: string;
  description: string;
  /** Optional same-host raster avatar from SillyTavern's user avatar directory. */
  avatar?: string;
}

export const CUSTOM_PROTAGONIST_NAME_LIMIT = 40;
export const CUSTOM_PROTAGONIST_DESCRIPTION_LIMIT = 12_000;
const AVATAR_DIRECTORY = 'User%20Avatars/';
const BIDI_CONTROLS = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u;

/** Build a browser-relative path from one known persona avatar filename. */
export function tavernPersonaAvatarPath(filename: unknown): string | undefined {
  if (typeof filename !== 'string' || filename.length > 240 || filename.trim() !== filename
    || filename.startsWith('.') || !/\.(?:png|jpe?g|webp|avif|gif)$/i.test(filename)
    || /[\\/:?#%\u0000-\u001f\u007f-\u009f\ud800-\udfff]/u.test(filename)
    || BIDI_CONTROLS.test(filename)) return undefined;
  return AVATAR_DIRECTORY + encodeURIComponent(filename);
}

function normalizeAvatar(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 2_000 || !value.startsWith(AVATAR_DIRECTORY)) return undefined;
  try { return tavernPersonaAvatarPath(decodeURIComponent(value.slice(AVATAR_DIRECTORY.length))); }
  catch { return undefined; }
}

function limitDescription(value: string): string {
  // Bound by UTF-16 units for predictable saves and form validation. Do not
  // slice a surrogate pair if a large native persona description is clipped.
  let limited = value.slice(0, CUSTOM_PROTAGONIST_DESCRIPTION_LIMIT);
  if (/[\ud800-\udbff]$/.test(limited)) limited = limited.slice(0, -1);
  return limited.trimEnd();
}

/** Keep prose and macros as literal text; importing a profile never runs them. */
export function normalizeCustomProtagonistProfile(raw: unknown): CustomProtagonistProfile | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const { name: rawName, description: rawDescription, avatar: rawAvatar } = raw as Record<string, unknown>;
  if (typeof rawName !== 'string') return null;
  // Sanitize pipes and angle brackets to fullwidth equivalents so RP names work safely without breaking tags.
  const name = rawName.trim().replace(/\s+/gu, ' ')
    .replaceAll('|', '｜').replaceAll('<', '＜').replaceAll('>', '＞');
  if (!name || name.length > CUSTOM_PROTAGONIST_NAME_LIMIT
    || /[\u0000-\u001f\u007f-\u009f\ud800-\udfff]/u.test(name) || BIDI_CONTROLS.test(name)) return null;
  const description = typeof rawDescription === 'string'
    ? limitDescription(rawDescription.replace(/\r\n?/g, '\n')
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\ud800-\udfff]/gu, '').trim())
    : '';
  const avatar = normalizeAvatar(rawAvatar);
  return { name, description, ...(avatar ? { avatar } : {}) };
}
