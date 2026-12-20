import { extendTailwindMerge } from 'tailwind-merge';

/**
 * Class-name helper shared by every primitive in the library.
 *
 * Merges with tailwind-merge, extended with this library's theme utilities
 * (see src/styles/theme.css) so they resolve by argument order instead of
 * stylesheet cascade:
 * - custom font sizes (`text-page-title`, `text-section-title`, `text-body`,
 *   `text-small`, `text-caption`, `text-label`) join the `font-size` group — without this
 *   they classify as text colors and silently drop a size/color pair;
 * - named spacing values (`page-x`, `card-sm`, `card`, `card-lg`, `section`,
 *   `control`) join the spacing theme, so `px-page-x`, `p-card`, … conflict
 *   with their numeric counterparts;
 * - named containers (`content`, `content-wide`), durations (`fast`, `base`,
 *   `slow`), easings (`standard`, `emphasized`), z-indexes (`dropdown`,
 *   `modal`, …) and animations (`fade-in`, `slide-up`) join their respective
 *   groups.
 *
 * When two conflicting utilities known to the merger land in the same class
 * list (e.g. a host `className` setting padding a component already sets),
 * the later argument wins and the earlier conflicting utility is dropped.
 * Falsy values are filtered out. A host `className` therefore overrides
 * conflicting component utilities, while utilities for different properties
 * (e.g. text size vs text color) are preserved. Utilities the merger does
 * not know (standalone `@utility` names such as `focus-ring`, arbitrary
 * host classes) pass through untouched — both are emitted and the winner
 * is decided by stylesheet cascade order.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: ['page-x', 'card-sm', 'card', 'card-lg', 'section', 'control'],
      container: ['content', 'content-wide'],
      animate: ['fade-in', 'slide-up'],
      ease: ['standard', 'emphasized'],
    },
    classGroups: {
      'font-size': [{ text: ['page-title', 'section-title', 'body', 'small', 'caption', 'label'] }],
      duration: [{ duration: ['fast', 'base', 'slow'] }],
      z: [{ z: ['base', 'sticky', 'dropdown', 'overlay', 'modal', 'toast', 'tooltip'] }],
    },
  },
});

export function cn(...values: Array<string | false | null | undefined>): string {
  return twMerge(...values);
}
