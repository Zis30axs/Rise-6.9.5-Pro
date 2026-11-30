/** An idempotency key, not an access token. randomUUID can be absent on a LAN HTTP origin. */
export function phoneRequestId(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return 'phone-' + Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
}
