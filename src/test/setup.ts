import '@testing-library/jest-dom/vitest';

// The app shell declares the language; mirror it for axe's page-level rules.
document.documentElement.lang = 'en';

// jsdom has no canvas; axe probes it for color-contrast and handles a null
// context as "incomplete" instead of a violation. Silences jsdom's warning.
HTMLCanvasElement.prototype.getContext = (() =>
  null) as typeof HTMLCanvasElement.prototype.getContext;
