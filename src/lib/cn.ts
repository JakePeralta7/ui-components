/** Tiny class-name joiner shared by every primitive in the library. */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}
