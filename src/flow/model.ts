export interface FlowPosition {
  x: number;
  y: number;
  zoom?: number | null;
  bend?: number | null;
}

export interface FlowRouteLike {
  source_id: number | string;
  sink_name: string;
}

export interface FlowLayoutNode {
  id: string;
  x?: number;
  y?: number;
}

export const NODE_W = 196;
export const NODE_H = 96;
export const ROW_GAP = 132;
export const SOURCE_X = 40;
export const SINK_X = 520;

export const VIEW_KEY = 'view:viewport';
export const ZOOM_MIN = 0.2;
export const ZOOM_MAX = 1.8;
export const BEND_LIMIT = 180;

export interface FlowDraft<Route extends FlowRouteLike = FlowRouteLike> {
  name: string;
  description: string;
  enabled: boolean;
  routes: Route[];
  layout: Record<string, FlowPosition>;
}

export interface ParsedRouteKey {
  sourceId: number;
  sinkName: string;
}

export function srcKey(id: number | string): string {
  return `src:${id}`;
}

export function sinkKey(name: string): string {
  return `sink:${name}`;
}

export function routeKey(route: FlowRouteLike): string {
  return `${route.source_id}::${route.sink_name}`;
}

export function edgeLayoutKey(key: string): string {
  return `edge:${key}`;
}

export function parseRouteKey(key: string): ParsedRouteKey | null {
  const separator = key.indexOf('::');
  if (separator < 1) return null;
  const sourceId = Number(key.slice(0, separator));
  const sinkName = key.slice(separator + 2);
  if (!Number.isInteger(sourceId) || !sinkName) return null;
  return { sourceId, sinkName };
}

export function parseSourceKey(key: string): number | null {
  if (!key.startsWith('src:') || key.length === 4) return null;
  const id = Number(key.slice(4));
  return Number.isInteger(id) ? id : null;
}

export function parseSinkKey(key: string): string | null {
  return key.startsWith('sink:') && key.length > 5 ? key.slice(5) : null;
}

export function normalizeRoutes(routes: FlowRouteLike[]): string[] {
  return routes.map(routeKey).sort();
}

function finite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

export function layoutShape(
  layout: Record<string, FlowPosition>,
): Array<[string, number, number, number | null, number | null]> {
  return Object.keys(layout)
    .sort()
    .map((key) => {
      const point = layout[key];
      return [
        key,
        point?.x ?? 0,
        point?.y ?? 0,
        finite(point?.zoom),
        finite(point?.bend),
      ];
    });
}

export function draftShape<Route extends FlowRouteLike>(draft: FlowDraft<Route>): string {
  return JSON.stringify({
    name: draft.name.trim(),
    description: draft.description.trim(),
    enabled: draft.enabled,
    routes: normalizeRoutes(draft.routes),
    layout: layoutShape(draft.layout),
  });
}

export function draftFromFlow<
  Route extends FlowRouteLike,
  Flow extends { name: string; description: string; enabled: boolean; routes: Route[]; layout: Record<string, FlowPosition> },
>(flow: Flow): FlowDraft<Route> {
  return {
    name: flow.name,
    description: flow.description,
    enabled: flow.enabled,
    routes: flow.routes.map((route) => ({ ...route })),
    layout: Object.fromEntries(
      Object.entries(flow.layout).map(([key, position]) => [key, { ...position }]),
    ),
  };
}

export function autoLayout(sourceIds: Array<number | string>, sinkNames: string[]): Record<string, FlowPosition> {
  const layout: Record<string, FlowPosition> = {};
  sourceIds.forEach((id, index) => {
    layout[srcKey(id)] = { x: SOURCE_X, y: 24 + index * ROW_GAP };
  });
  sinkNames.forEach((name, index) => {
    layout[sinkKey(name)] = { x: SINK_X, y: 24 + index * ROW_GAP };
  });
  return layout;
}

export function layoutForRoutes(
  routes: FlowRouteLike[],
  current: Record<string, FlowPosition>,
): Record<string, FlowPosition> {
  const wanted = autoLayout(
    [...new Set(routes.map((route) => route.source_id))],
    [...new Set(routes.map((route) => route.sink_name))],
  );
  return Object.fromEntries(
    Object.keys(wanted).map((key) => [key, current[key] ?? wanted[key]]),
  );
}

export function visibleLayout(
  routes: FlowRouteLike[],
  current: Record<string, FlowPosition>,
): Record<string, FlowPosition> {
  const layout = layoutForRoutes(routes, current);
  Object.entries(current).forEach(([key, position]) => {
    if (parseSourceKey(key) !== null || parseSinkKey(key) !== null) {
      layout[key] ??= { ...position };
    }
  });
  return layout;
}

export function layoutMetadata(
  layout: Record<string, FlowPosition>,
): Record<string, FlowPosition> {
  return Object.fromEntries(
    Object.entries(layout).filter(
      ([key]) => key === VIEW_KEY || key.startsWith('edge:'),
    ),
  );
}

export function autoLayoutWithMetadata(
  routes: FlowRouteLike[],
  current: Record<string, FlowPosition>,
  sources: Array<{ id: number | string }>,
  sinks: Array<{ name: string }>,
): Record<string, FlowPosition> {
  const sourceIds = new Set<number | string>(routes.map((route) => route.source_id));
  const sinkNames = new Set(routes.map((route) => route.sink_name));
  Object.keys(current).forEach((key) => {
    const sourceId = parseSourceKey(key);
    const sinkName = parseSinkKey(key);
    if (sourceId !== null && sources.some((source) => String(source.id) === String(sourceId))) {
      sourceIds.add(sourceId);
    }
    if (sinkName !== null && sinks.some((sink) => sink.name === sinkName)) {
      sinkNames.add(sinkName);
    }
  });
  return {
    ...layoutMetadata(current),
    ...autoLayout([...sourceIds], [...sinkNames]),
  };
}

export function edgeBend(
  layout: Record<string, FlowPosition>,
  key: string,
): number {
  const point = layout[edgeLayoutKey(key)];
  if (!point) return 0;
  return clamp(finite(point.bend) ?? finite(point.y) ?? 0, -BEND_LIMIT, BEND_LIMIT);
}

export function sanitizeLayout(
  layout: Record<string, FlowPosition>,
  sources: Array<{ id: number | string }>,
  sinks: Array<{ name: string }>,
  routes: FlowRouteLike[] = [],
): Record<string, FlowPosition> {
  const validNodes = new Set([
    ...sources.map((source) => srcKey(source.id)),
    ...sinks.map((sink) => sinkKey(sink.name)),
  ]);
  const validRoutes = new Set(routes.map(routeKey));

  return Object.fromEntries(
    Object.entries(layout).flatMap<[string, FlowPosition]>(([key, point]) => {
      if (!point) return [];
      if (key === VIEW_KEY) {
        const x = finite(point.x);
        const y = finite(point.y);
        if (x === null || y === null) return [];
        const zoom = finite(point.zoom);
        return [
          [
            key,
            {
              x: Math.round(x),
              y: Math.round(y),
              ...(zoom === null ? {} : { zoom: clamp(zoom, ZOOM_MIN, ZOOM_MAX) }),
            },
          ],
        ];
      }
      if (key.startsWith('edge:')) {
        if (!validRoutes.has(key.slice(5))) return [];
        const bend = finite(point.bend) ?? finite(point.y);
        if (bend === null) return [];
        const rounded = Math.round(bend);
        return [[key, { x: 0, y: rounded, bend: clamp(rounded, -BEND_LIMIT, BEND_LIMIT) }]];
      }
      if (!validNodes.has(key)) return [];
      const x = finite(point.x);
      const y = finite(point.y);
      if (x === null || y === null) return [];
      return [[key, { x: Math.round(x), y: Math.round(y) }]];
    }),
  );
}

export function dedupeRoutes<Route extends FlowRouteLike>(routes: Route[]): Route[] {
  const seen = new Set<string>();
  return routes.filter((route) => {
    const key = routeKey(route);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
