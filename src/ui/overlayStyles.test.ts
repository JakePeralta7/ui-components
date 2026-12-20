import { describe, expect, it } from 'vitest';
import {
  OVERLAY_BACKDROP_CLASS,
  OVERLAY_BODY_CLASS,
  OVERLAY_CARD_ANIMATION_CLASS,
  OVERLAY_CENTER_PANEL_ANIMATION_CLASS,
  OVERLAY_CLOSE_CLASS,
  OVERLAY_CONTENT_ANIMATION_CLASS,
  OVERLAY_FOOTER_CLASS,
  OVERLAY_HEADER_CLASS,
  OVERLAY_PANEL_CLASS,
  OVERLAY_SLIDE_BACKDROP_CLASS,
  OVERLAY_SLIDE_PANEL_CLASS,
  overlayPanelClass,
} from './overlayStyles';

const ANIMATION_CLASSES = [
  OVERLAY_BACKDROP_CLASS,
  OVERLAY_CONTENT_ANIMATION_CLASS,
  OVERLAY_CARD_ANIMATION_CLASS,
  OVERLAY_CENTER_PANEL_ANIMATION_CLASS,
  OVERLAY_SLIDE_PANEL_CLASS,
];

describe('overlayStyles', () => {
  it('uses the semantic scrim at 40% light and 60% dark with a blurred backdrop', () => {
    expect(OVERLAY_BACKDROP_CLASS).toContain('bg-overlay-scrim/40');
    expect(OVERLAY_BACKDROP_CLASS).toContain('dark:bg-overlay-scrim/60');
    expect(OVERLAY_BACKDROP_CLASS).toContain('backdrop-blur-sm');
    expect(OVERLAY_BACKDROP_CLASS).toContain('z-overlay');
    expect(OVERLAY_SLIDE_BACKDROP_CLASS).toBe('');
  });

  it('animates enter and exit through the shared motion tokens', () => {
    for (const className of ANIMATION_CLASSES) {
      expect(className).toContain('animate-in');
      expect(className).toContain('animate-out');
      expect(className).toContain('[animation-duration:var(--motion-enter)]');
      expect(className).toContain('[animation-duration:var(--motion-exit)]');
      // No hard-coded timing: the reduced-motion block in theme.css owns the
      // neutralized values, and token drift must stay impossible here.
      expect(className).not.toMatch(/duration-\d+/);
      expect(className).not.toMatch(/\d+ms/);
    }
  });

  it('keeps the dialog Content fade separate from the inner Card motion', () => {
    expect(OVERLAY_CONTENT_ANIMATION_CLASS).toContain('fade-in-0');
    expect(OVERLAY_CONTENT_ANIMATION_CLASS).toContain('fade-out-0');
    expect(OVERLAY_CONTENT_ANIMATION_CLASS).not.toContain('zoom');
    expect(OVERLAY_CONTENT_ANIMATION_CLASS).not.toContain('slide');

    expect(OVERLAY_CARD_ANIMATION_CLASS).toContain('group-data-[state=open]:animate-in');
    expect(OVERLAY_CARD_ANIMATION_CLASS).toContain('group-data-[state=open]:zoom-in-95');
    expect(OVERLAY_CARD_ANIMATION_CLASS).toContain(
      'group-data-[state=open]:slide-in-from-bottom-1',
    );
    expect(OVERLAY_CARD_ANIMATION_CLASS).toContain('group-data-[state=closed]:zoom-out-95');
  });

  it('fades, zooms and rises the centered panel without touching the translate centering', () => {
    expect(OVERLAY_CENTER_PANEL_ANIMATION_CLASS).toContain('fade-in-0');
    expect(OVERLAY_CENTER_PANEL_ANIMATION_CLASS).toContain('zoom-in-95');
    expect(OVERLAY_CENTER_PANEL_ANIMATION_CLASS).toContain('slide-in-from-bottom-1');
    expect(OVERLAY_CENTER_PANEL_ANIMATION_CLASS).toContain('zoom-out-95');
    expect(OVERLAY_CENTER_PANEL_ANIMATION_CLASS).not.toContain('translate');

    const centered = overlayPanelClass('center', 'md');
    expect(centered).toContain('-translate-x-1/2');
    expect(centered).toContain('-translate-y-1/2');
    expect(centered).toContain('z-modal');
    expect(centered).toContain('shadow-overlay');
  });

  it('keeps the slideover directional slide with emphasized enter motion', () => {
    expect(OVERLAY_SLIDE_PANEL_CLASS).toContain('slide-in-from-right');
    expect(OVERLAY_SLIDE_PANEL_CLASS).toContain('slide-out-to-right');
    expect(OVERLAY_SLIDE_PANEL_CLASS).toContain('ease-emphasized');
    expect(OVERLAY_SLIDE_PANEL_CLASS).toContain('ease-exit');

    const slideover = overlayPanelClass('right', 'md');
    expect(slideover).toContain('z-modal');
    expect(slideover).toContain('sm:rounded-s-overlay');
    expect(slideover).toContain('border-s');
    expect(slideover).toContain('border-border/70');
    expect(slideover).toContain('shadow-overlay');
    expect(slideover).toContain('dark:inset-ring-1');
  });

  it('carries the overlay surface, spacing and close-button language', () => {
    expect(OVERLAY_PANEL_CLASS).toContain('rounded-overlay');
    expect(OVERLAY_PANEL_CLASS).toContain('border-border/70');
    expect(OVERLAY_PANEL_CLASS).toContain('shadow-overlay');
    expect(OVERLAY_HEADER_CLASS).toContain('px-6');
    expect(OVERLAY_HEADER_CLASS).toContain('py-5');
    expect(OVERLAY_BODY_CLASS).toContain('px-6');
    expect(OVERLAY_BODY_CLASS).toContain('py-4');
    expect(OVERLAY_FOOTER_CLASS).toContain('border-border/60');
    expect(OVERLAY_FOOTER_CLASS).toContain('bg-bg-muted/30');
    expect(OVERLAY_CLOSE_CLASS).toContain('size-8');
    expect(OVERLAY_CLOSE_CLASS).toContain('text-fg-muted');
    expect(OVERLAY_CLOSE_CLASS).toContain('focus-ring');
  });
});
