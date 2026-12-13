/**
 * Peer-dependency dedupe for hosts compiling ui-components source.
 *
 * Sources imported from the ui-components submodule resolve their peer
 * dependencies from the submodule's own node_modules unless explicitly
 * deduped; a second React copy breaks hooks (for example "Cannot read
 * properties of null (reading 'useId')"). This module is the single
 * implementation of the dedupe list and the react/react-dom aliases
 * hosts previously copy-pasted into their vite.config.ts.
 *
 * Host usage (from web/vite.config.ts, consuming this repo as a submodule):
 *   import { dedupeResolveConfig } from './ui-components/tooling/dedupe.mjs';
 *
 *   const nodeModulesDir = fileURLToPath(new URL('./node_modules', import.meta.url));
 *   const peerResolve = dedupeResolveConfig(nodeModulesDir);
 *   resolve: {
 *     dedupe: peerResolve.dedupe,
 *     // Merge with the host's own aliases (for example @ui) so neither
 *     // set overwrites the other:
 *     alias: [...peerResolve.alias, { find: /^@ui\$/, replacement: uiSource }],
 *   }
 */
import { join } from 'node:path';

/**
 * Peer packages that must resolve to a single host copy. This is
 * intentionally not all of peerDependencies (react-router-dom,
 * tailwindcss, tailwind-merge and tw-animate-css are excluded): it
 * scopes to packages where a second copy breaks hooks or singleton
 * state — react/react-dom, the Radix packages the library uses,
 * lucide-react, and the optional peers sonner (shared toast store)
 * and @xyflow/react (shared flow store/provider).
 */
export const PEER_DEDUPE = [
  'react',
  'react-dom',
  '@radix-ui/react-dialog',
  '@radix-ui/react-dropdown-menu',
  '@radix-ui/react-popover',
  '@radix-ui/react-slot',
  '@radix-ui/react-switch',
  'lucide-react',
  'sonner',
  '@xyflow/react',
];

/**
 * Build the Vite resolve fragments (dedupe list plus react/react-dom
 * aliases) rooted at the host's node_modules directory.
 *
 * @param {string} nodeModulesDir Absolute path to the host's node_modules
 *   directory (the folder containing react/ and react-dom/).
 * @returns {{ dedupe: string[], alias: Array<{ find: RegExp, replacement: string }> }}
 *   A fresh object on every call; spread or merge it into resolve.
 */
export function dedupeResolveConfig(nodeModulesDir) {
  if (!nodeModulesDir || typeof nodeModulesDir !== 'string') {
    throw new TypeError(
      'dedupeResolveConfig: nodeModulesDir (absolute path to the host node_modules directory) is required.',
    );
  }
  const reactDir = join(nodeModulesDir, 'react');
  const reactDomDir = join(nodeModulesDir, 'react-dom');
  return {
    dedupe: [...PEER_DEDUPE],
    alias: [
      { find: /^react$/, replacement: reactDir },
      { find: /^react\/jsx-runtime$/, replacement: join(reactDir, 'jsx-runtime.js') },
      { find: /^react\/jsx-dev-runtime$/, replacement: join(reactDir, 'jsx-dev-runtime.js') },
      { find: /^react-dom$/, replacement: reactDomDir },
      { find: /^react-dom\/client$/, replacement: join(reactDomDir, 'client.js') },
    ],
  };
}

export default dedupeResolveConfig;
