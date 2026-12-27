import type { ResidentIdentityCard } from './identity-card';
import { ageOn, myNumberExpiry, wardOfAddress } from './credentials';

const dotted = /^\d{4}\.\d{2}\.\d{2}$/;

function birthLabel(date: string): string {
  if (!dotted.test(date)) return date || '—';
  const [y, m, d] = date.split('.').map(Number);
  const era = date >= '2019.05.01' ? `令和${y - 2018}年`
    : date >= '1989.01.08' ? `平成${y - 1988}年`
    : date >= '1926.12.25' ? `昭和${y - 1925}年` : '';
  return `${y}年${m}月${d}日生${era ? `（${era}）` : ''}`;
}

/** A read-only projection of the existing, fictional identity record. Never backfill an absent or redacted serial. */
export function civilCredential(card: ResidentIdentityCard) {
  const serial = /^\d{4}-\d{4}-\d{4}-\d{2}$/.test(card.cardSerial) ? card.cardSerial.split('-') : [];
  const hasStatutoryFields =
    dotted.test(card.birthDate) &&
    (card.gender === '女' || card.gender === '男') &&
    Boolean(card.residenceAddress.trim()) &&
    !/未登记|未填写|未公开|未确定|^—$/.test(card.residenceAddress);
  const issued = serial.length > 0 && dotted.test(card.issueDate) && hasStatutoryFields;
  const age = ageOn(card.birthDate, card.issueDate);
  const ward = wardOfAddress(card.residenceAddress);
  return {
    issued,
    name: card.name,
    nativeName: card.nativeName,
    romanized: card.romanizedName,
    gender: card.gender,
    birthLabel: birthLabel(card.birthDate),
    address: card.residenceAddress,
    signature: card.signatureText,
    authority: ward ? `东京都${ward}长` : card.authorityLabel,
    jurisdiction: ward ? `东京都 · ${ward}` : card.municipality,
    seal: ward ? `${ward}长之印` : '区市町村长印',
    issue: card.issueDate,
    expiry: myNumberExpiry(card.birthDate, card.issueDate, age !== null && age < 18 ? 5 : 10) ?? '—',
    certificate: myNumberExpiry(card.birthDate, card.issueDate, 5) ?? '—',
    blocks: serial.slice(0, 3),
    securityCode: serial[2],
  };
}

export type CivilCredential = ReturnType<typeof civilCredential>;
