import { twMerge } from 'tailwind-merge';

/**
 * Class-name helper shared by every primitive in the library.
 *
 * Merges with tailwind-merge: when two conflicting utilities land in the
 * same class list (e.g. a host `className` setting padding a component
 * already sets), the later argument wins and the earlier conflicting
 * utility is dropped. Falsy values are filtered out. A host `className`
 * therefore overrides conflicting component utilities, while utilities
 * for different properties (e.g. text size vs text color) are preserved.
 */
export function cn(...values: Array<string | false | null | undefined>): string {
  return twMerge(...values);
}
