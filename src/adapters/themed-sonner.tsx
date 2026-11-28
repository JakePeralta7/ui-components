import { Toaster, type ToasterProps } from './sonner';

/**
 * Explicitly named wrapper for apps migrating from a hardcoded dark Toaster.
 * It follows `.dark`/useIsDark unless a `theme` prop is supplied.
 */
export function ThemedToaster(props: ToasterProps) {
  return <Toaster {...props} />;
}

export type ThemedToasterProps = ToasterProps;
