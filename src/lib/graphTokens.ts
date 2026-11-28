/**
 * Bridge for graph libraries (ReactFlow, Cytoscape, Monaco) that need raw CSS
 * values instead of Tailwind classes. Falls back safely during SSR.
 */
export function graphTokenValue(name: string, fallback = ''): string {
  if (typeof document === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function graphColor(name: string, fallback: string): string {
  const value = graphTokenValue(name);
  return value ? `hsl(${value})` : fallback;
}

/** Geometry shared by graph canvases; no raw colors live here. */
export const GRAPH_GEOMETRY = {
  nodeWidth: 220,
  nodeHeight: 88,
  nodeGap: 32,
  portRadius: 5,
  edgeStrokeWidth: 2,
  gridSize: 20,
  viewportPadding: 48,
  minZoom: 0.2,
  maxZoom: 2,
} as const;

export type GraphSemanticToken =
  | 'node-bg'
  | 'node-border'
  | 'node-fg'
  | 'edge'
  | 'port'
  | 'brand-port'
  | 'grid'
  | 'selection';

export const GRAPH_TOKEN_NAMES: Record<GraphSemanticToken, string> = {
  'node-bg': '--graph-node-bg',
  'node-border': '--graph-node-border',
  'node-fg': '--graph-node-fg',
  edge: '--graph-edge',
  port: '--graph-port',
  'brand-port': '--graph-brand-port',
  grid: '--graph-grid',
  selection: '--graph-selection',
};

/** CSS variable name for a semantic graph token. */
export function graphSemanticTokenName(token: GraphSemanticToken): string {
  return GRAPH_TOKEN_NAMES[token];
}

/** Raw CSS color for a semantic graph token, with an SSR-safe fallback. */
export function graphSemanticColor(token: GraphSemanticToken, fallback = 'currentColor'): string {
  return graphColor(GRAPH_TOKEN_NAMES[token], fallback);
}

/** Brand/accent port color shared by app-specific node types. */
export function graphBrandPortColor(fallback = 'currentColor'): string {
  return graphSemanticColor('brand-port', fallback);
}
