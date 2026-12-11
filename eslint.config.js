import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

/**
 * Focused lint: TypeScript correctness baseline (typescript-eslint
 * recommended, non-typed) plus React hook ordering and React Compiler
 * diagnostics (react-hooks recommended-latest). Full style linting is
 * intentionally left to consuming apps.
 */
export default tseslint.config(
  {
    ignores: ['storybook-static/**', 'node_modules/**'],
  },
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
        ecmaVersion: 2022,
        sourceType: 'module',
      },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs['recommended-latest'].rules,
    },
  },
);
