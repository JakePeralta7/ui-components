import { Overlay, type OverlayProps } from './Overlay';
import type { OverlaySize } from './overlayStyles';

export interface SlideoverProps
  extends Omit<OverlayProps, 'placement' | 'size' | 'panelClassName'> {
  size?: OverlaySize;
}

export function Slideover({ size = 'md', ...props }: SlideoverProps) {
  return <Overlay {...props} placement="right" size={size} />;
}
