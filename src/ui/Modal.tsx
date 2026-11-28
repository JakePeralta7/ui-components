import { Overlay, type OverlayProps } from './Overlay';
import type { OverlaySize } from './overlayStyles';

export interface ModalProps extends Omit<OverlayProps, 'placement' | 'size' | 'panelClassName'> {
  size?: OverlaySize;
}

export function Modal({ size = 'md', ...props }: ModalProps) {
  return <Overlay {...props} placement="center" size={size} />;
}
