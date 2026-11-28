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
