/**
 * React Hook Form bridge — the only entry point that requires the optional
 * `react-hook-form`, `zod`, and `@hookform/resolvers` peers. The main
 * barrel (`src/index.ts`) never imports this module, so apps that do not
 * use it need none of the three.
 */

/**
 * One import home for the zod resolver: consumers write
 * `import { zodResolver } from '@ui/forms'` instead of depending on the
 * `@hookform/resolvers/zod` deep import directly. The deep import keeps
 * working for apps that prefer it; this is a plain re-export, not a wrap.
 */
export { zodResolver } from '@hookform/resolvers/zod';
export {
  RhfField,
  type RhfFieldApi,
  type RhfFieldProps,
  RhfSelectField,
  type RhfSelectFieldProps,
  type RhfSelectOption,
  RhfTextareaField,
  type RhfTextareaFieldProps,
  RhfTextField,
  type RhfTextFieldProps,
} from './RhfField';
export {
  type ApplyServerFieldErrorsOptions,
  applyServerFieldErrors,
  type FormErrorsToSummaryItemsOptions,
  formErrorsToSummaryItems,
  rhfFieldId,
  type ServerFieldErrors,
} from './serverErrors';
