/** The bare preview may omit large offline illustrations. A blank pixel isn't a portrait. */
export function handsetImage(source?: string) {
  return source && !source.startsWith('data:image/gif;base64,R0lGODlhAQABA') ? source : undefined;
}
