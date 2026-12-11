/**
 * Tiny class-name joiner shared by every primitive in the library.
 *
 * Plain joiner — NOT tailwind-merge: when two conflicting utilities land in
 * the same class list (e.g. a host `className` setting padding a component
 * already sets), both classes are emitted and the winner is decided by
 * stylesheet cascade order, not argument order. Treat `className` props as
 * additive (new utilities), not as overrides of conflicting component ones.
 */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}
