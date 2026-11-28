/**
 * Convenience barrel for both adapters. Apps that do not use sonner or react
 * router should import the individual entry points instead, so the optional
 * peer dependency is not pulled into their bundle.
 */
export {
  ReactRouterUiProvider,
  type ReactRouterUiProviderProps,
} from './react-router';
export { Toaster, type ToasterProps } from './sonner';
export { ThemedToaster, type ThemedToasterProps } from './themed-sonner';
