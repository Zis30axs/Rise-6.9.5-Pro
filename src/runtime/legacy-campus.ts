/** This ID may still appear in old saves. Never assign it to another resident. */
export const RETIRED_CAMPUS_ID = 'oc-dropout';

/** Keep historical contacts and messages readable without re-registering the retired artwork. */
export function savedPortrait(value: unknown): unknown {
  return value === RETIRED_CAMPUS_ID ? 'busin' : value;
}
