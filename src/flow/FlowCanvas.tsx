import {
  Background,
  BackgroundVariant,
  BaseEdge,
  type Connection,
  ControlButton,
  Controls,
  type Edge,
  type EdgeChange,
  EdgeLabelRenderer,
  type EdgeProps,
  EdgeToolbar,
  Handle,
  MarkerType,
  MiniMap,
  type Node,
  type NodeChange,
  type NodeProps,
  NodeToolbar,
  type OnConnect,
  type OnEdgesChange,
  type OnNodesChange,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Crosshair,
  Database,
  Info,
  LayoutGrid,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Trash,
} from 'lucide-react';
import {
  type DragEvent as ReactDragEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { graphColor, graphSemanticColor, graphTokenValue } from '../lib/graphTokens';
import type { BadgeVariant } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/FormField';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../ui/Menu';
import { statusTone } from '../ui/StatusBadge';
import { Tooltip } from '../ui/Tooltip';
import {
  BEND_LIMIT,
  clamp,
  edgeBend,
  type FlowPosition,
  NODE_H,
  NODE_W,
  ROW_GAP,
  SINK_X,
  SOURCE_X,
  VIEW_KEY,
  ZOOM_MAX,
  ZOOM_MIN,
} from './model';

export type FlowNodeKind = 'source' | 'sink';

export interface FlowCanvasNode {
  id: string;
  kind: FlowNodeKind;
  name: string;
  typeLabel: string;
  detailLabel?: string;
  statusLabel?: string;
  enabled?: boolean;
  warning?: string;
  icon?: ReactNode;
  deletable?: boolean;
  connectable?: boolean;
}

export interface FlowCanvasEdge {
  id: string;
  source: string;
  target: string;
  warning?: string;
  warningShort?: string;
  status?: string;
  tooltip?: string;
  relatedFlows?: Array<{ id: number | string; name: string }>;
  bend?: number;
  bendable?: boolean;
  deletable?: boolean;
}

export interface FlowCanvasPaletteItem {
  key: string;
  kind: FlowNodeKind;
  name: string;
  enabled?: boolean;
}

export interface FlowCanvasProps {
  nodes: FlowCanvasNode[];
  edges: FlowCanvasEdge[];
  layout: Record<string, FlowPosition>;
  paletteItems?: FlowCanvasPaletteItem[];
  flowId?: number | string | null;
  readOnly?: boolean;
  showPalette?: boolean;
  selectedEdgeId?: string | null;
  viewport?: FlowPosition | null;
  effectiveMap?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onConnectNodes?: (sourceId: string, targetId: string) => void;
  onRemoveEdge?: (edgeId: string) => void;
  onMoveNode?: (nodeId: string, position: FlowPosition) => void;
  onPlaceNode?: (nodeId: string, position: FlowPosition) => void;
  onRemoveNode?: (nodeId: string) => void;
  onOpenNode?: (nodeId: string) => void;
  onAutoLayout?: () => void;
  onSelectedEdgeChange?: (edgeId: string | null) => void;
  onViewportChange?: (viewport: FlowPosition) => void;
  onBendEdge?: (edgeId: string, bend: number) => void;
  onOpenFlow?: (flowId: number | string) => void;
}

const EDGE_TOOLBAR_OFFSET = 24;

interface EntityNodeData extends Record<string, unknown> {
  node: FlowCanvasNode;
  routeCount: number;
  onRemove?: (() => void) | undefined;
  onOpen?: (() => void) | undefined;
}

interface RouteEdgeData extends Record<string, unknown> {
  edge: FlowCanvasEdge;
  onBend: (key: string, bend: number) => void;
  onRemove?: (() => void) | undefined;
  onOpenFlow?: ((flowId: number | string) => void) | undefined;
  onSelect?: (key: string) => void;
}

type EntityNode = Node<EntityNodeData, 'entity'>;
type RouteFlowEdge = Edge<RouteEdgeData, 'route'>;

interface ContextMenuState {
  x: number;
  y: number;
  kind: 'node' | 'edge' | 'pane';
  id?: string;
}

function edgeStroke(
  tone: BadgeVariant | null,
  warning: string | undefined,
  selected: boolean,
): string {
  if (selected) return graphSemanticColor('selection', 'hsl(220 90% 60%)');
  if (warning) return graphColor('--warning-500', 'hsl(38 92% 50%)');
  if (tone === 'danger') return graphColor('--danger-500', 'hsl(0 72% 51%)');
  if (tone === 'success') return graphColor('--success-500', 'hsl(142 70% 40%)');
  if (tone === 'warning') return graphColor('--warning-500', 'hsl(38 92% 50%)');
  return graphSemanticColor('edge', 'hsl(215 14% 75%)');
}

function compactStatus(status: string): string {
  return status.replace(/[_-]/g, ' ').slice(0, 22);
}

function routePath(
  sourceX: number,
  sourceY: number,
  targetX: number,
  targetY: number,
  bend: number,
): [string, number, number] {
  const deltaX = targetX - sourceX;
  const control1X = sourceX + deltaX * 0.42;
  const control2X = targetX - deltaX * 0.42;
  const control1Y = sourceY + bend;
  const control2Y = targetY + bend;
  return [
    `M ${sourceX},${sourceY} C ${control1X},${control1Y} ${control2X},${control2Y} ${targetX},${targetY}`,
    (sourceX + targetX) / 2,
    (sourceY + targetY) / 2 + bend * 0.75,
  ];
}

function EntityNodeCard({ data, selected }: NodeProps<EntityNode>) {
  const node = data.node;
  const isSource = node.kind === 'source';
  const enabled = node.enabled !== false;
  const icon = node.icon ?? (
    <Database size={18} className="shrink-0 text-fg-muted" aria-hidden="true" />
  );
  const toolbarVisible = selected && Boolean(data.onRemove || data.onOpen);
  return (
    <>
      <NodeToolbar
        isVisible={toolbarVisible}
        position={Position.Top}
        offset={10}
        align="start"
        className="flow-action-toolbar nodrag nopan"
      >
        {data.onOpen ? (
          <button
            type="button"
            aria-label={`Configure ${node.name}`}
            title="Configure"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              data.onOpen?.();
            }}
          >
            <Settings2 size={14} aria-hidden="true" />
          </button>
        ) : null}
        {data.onRemove ? (
          <button
            type="button"
            aria-label={`Remove ${node.name} from flow`}
            title="Remove from flow"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              data.onRemove?.();
            }}
          >
            <Trash size={14} aria-hidden="true" />
          </button>
        ) : null}
      </NodeToolbar>
      <div
        className={`flow-node flow-node--${node.kind} ${selected ? 'flow-node--selected' : ''} ${enabled ? '' : 'flow-node--disabled'}`}
        title={
          node.warning ??
          [
            `${isSource ? 'Source' : 'Destination'}: ${node.name}`,
            node.typeLabel,
            node.detailLabel,
            node.statusLabel ?? (enabled ? 'Enabled' : 'Disabled'),
            `${data.routeCount} route${data.routeCount === 1 ? '' : 's'}`,
          ]
            .filter(Boolean)
            .join(' · ')
        }
      >
        <Handle
          type={isSource ? 'source' : 'target'}
          position={isSource ? Position.Right : Position.Left}
          className="flow-node-handle"
          isConnectable={node.connectable !== false && enabled}
          aria-label={`${isSource ? 'Source' : 'Destination'} connection point for ${node.name}`}
        />
        <div className="flow-node-topline">
          <span className="flow-node-kind">{isSource ? 'SOURCE' : 'DESTINATION'}</span>
          {node.warning ? (
            <span className="flow-node-warning" title={node.warning}>
              !
            </span>
          ) : null}
        </div>
        <div className="flow-node-main">
          {icon}
          <div className="min-w-0">
            <div className="flow-node-name">{node.name}</div>
            <div className="flow-node-type">
              {node.typeLabel}
              {node.detailLabel ? ` · ${node.detailLabel}` : ''}
            </div>
          </div>
        </div>
        <div className="flow-node-meta">
          <span className={`flow-node-status ${enabled ? 'is-enabled' : 'is-disabled'}`}>
            {node.statusLabel ?? (enabled ? 'Enabled' : 'Disabled')}
          </span>
          <span>
            {data.routeCount} route{data.routeCount === 1 ? '' : 's'}
          </span>
        </div>
      </div>
    </>
  );
}

function RouteEdgeView(props: EdgeProps<RouteFlowEdge>) {
  if (!props.data) return null;
  return <RouteEdgeContent {...props} data={props.data} />;
}

function RouteEdgeContent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  selected,
  markerEnd,
}: EdgeProps<RouteFlowEdge> & { data: RouteEdgeData }) {
  const { screenToFlowPosition } = useReactFlow();
  const dragRef = useRef<{ startY: number; startBend: number } | null>(null);
  const edge = data.edge;
  const bend = clamp(edge.bend ?? 0, -BEND_LIMIT, BEND_LIMIT);
  const [path, labelX, labelY] = routePath(sourceX, sourceY, targetX, targetY, bend);
  const tone = edge.status ? statusTone(edge.status) : null;
  const stroke = edgeStroke(tone, edge.warning, Boolean(selected));

  const startBendDrag = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (edge.bendable === false || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      dragRef.current = { startY: point.y, startBend: bend };
    },
    [bend, edge.bendable, screenToFlowPosition],
  );

  const moveBendDrag = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      const drag = dragRef.current;
      if (!drag) return;
      event.stopPropagation();
      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      data.onBend(id, clamp(drag.startBend + point.y - drag.startY, -BEND_LIMIT, BEND_LIMIT));
    },
    [data, id, screenToFlowPosition],
  );

  const stopBendDrag = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current) return;
    event.stopPropagation();
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  }, []);

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        {...(markerEnd !== undefined ? { markerEnd } : {})}
        interactionWidth={18}
        style={{ stroke, strokeWidth: selected ? 3 : 2 }}
      />
      <EdgeToolbar
        edgeId={id}
        x={labelX}
        y={labelY - EDGE_TOOLBAR_OFFSET}
        alignY="bottom"
        isVisible={Boolean(selected && edge.deletable !== false)}
        className="flow-action-toolbar nodrag nopan"
      >
        <button
          type="button"
          aria-label="Reset bend"
          title="Reset bend"
          disabled={bend === 0}
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            data.onBend(id, 0);
          }}
        >
          <RotateCcw size={14} aria-hidden="true" />
        </button>
        {(edge.relatedFlows ?? []).map((flow) => (
          <button
            key={String(flow.id)}
            type="button"
            aria-label={`Open flow: ${flow.name}`}
            title={`Open flow: ${flow.name}`}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              data.onOpenFlow?.(flow.id);
            }}
          >
            <LayoutGrid size={14} aria-hidden="true" />
          </button>
        ))}
        {data.onRemove ? (
          <button
            type="button"
            aria-label={`Delete route ${id}`}
            title="Delete route"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              data.onRemove?.();
            }}
          >
            <Trash size={14} aria-hidden="true" />
          </button>
        ) : null}
      </EdgeToolbar>
      <EdgeLabelRenderer>
        <div
          className="flow-edge-label-anchor nodrag nopan"
          style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
        >
          <div className={`flow-edge-label ${edge.warning || tone ? '' : 'is-quiet'}`}>
            <Tooltip content={edge.tooltip ?? 'Route'} position="top">
              <button
                type="button"
                className="flow-edge-label-button"
                aria-label={edge.tooltip ?? 'Route'}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  data.onSelect?.(id);
                }}
              >
                {edge.warningShort ? (
                  <span className="flow-edge-warning">{edge.warningShort}</span>
                ) : null}
                {tone && edge.status ? (
                  <span className={`flow-edge-status is-${tone}`}>
                    {compactStatus(edge.status)}
                  </span>
                ) : null}
                {!edge.warningShort && !tone ? (
                  <>
                    <Info size={11} aria-hidden="true" className="text-fg-subtle" />
                    <span>Route</span>
                  </>
                ) : null}
              </button>
            </Tooltip>
            {selected && edge.bendable !== false ? (
              <button
                type="button"
                className="flow-edge-bend"
                aria-label={`Drag to bend route ${id}`}
                title="Drag vertically to bend this connection"
                onPointerDown={startBendDrag}
                onPointerMove={moveBendDrag}
                onPointerUp={stopBendDrag}
                onPointerCancel={stopBendDrag}
              >
                ↕
              </button>
            ) : null}
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

const nodeTypes = { entity: EntityNodeCard };
const edgeTypes = { route: RouteEdgeView };

function ContextMenu({
  state,
  onClose,
  children,
}: {
  state: ContextMenuState;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Menu
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <MenuTrigger asChild>
        <button
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          className="pointer-events-none fixed"
          style={{ left: state.x, top: state.y, width: 1, height: 1 }}
        />
      </MenuTrigger>
      <MenuContent align="start" sideOffset={0} className="w-56">
        {children}
      </MenuContent>
    </Menu>
  );
}

function FlowCanvasInner(props: FlowCanvasProps) {
  const {
    nodes: inputNodes,
    edges: inputEdges,
    layout,
    paletteItems = [],
    flowId = null,
    readOnly = false,
    showPalette = true,
    selectedEdgeId = null,
    viewport = null,
    emptyTitle = 'Blank canvas',
    emptyDescription = 'Drag a source and a destination from Components, then connect their handles.',
    onConnectNodes,
    onRemoveEdge,
    onMoveNode,
    onPlaceNode,
    onRemoveNode,
    onOpenNode,
    onAutoLayout,
    onSelectedEdgeChange,
    onViewportChange,
    onBendEdge,
    onOpenFlow,
  } = props;
  const { fitView, screenToFlowPosition, setViewport } = useReactFlow();
  const [selectedNodeIds, setSelectedNodeIds] = useState<Set<string>>(new Set());
  const [paletteQuery, setPaletteQuery] = useState('');
  const [menu, setMenu] = useState<ContextMenuState | null>(null);
  const viewportRef = useRef<FlowPosition | null>(viewport);
  const restoringRef = useRef(false);
  const restoreTimerRef = useRef<number | null>(null);
  const fitRetryRef = useRef<number | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const fitViewRef = useRef(fitView);
  const setViewportRef = useRef(setViewport);
  // Latest-ref updates run after commit (not during render).
  useEffect(() => {
    viewportRef.current = viewport;
    fitViewRef.current = fitView;
    setViewportRef.current = setViewport;
  });

  const nodeById = useMemo(() => new Map(inputNodes.map((n) => [n.id, n])), [inputNodes]);
  const routeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    inputEdges.forEach((e) => {
      counts.set(e.source, (counts.get(e.source) ?? 0) + 1);
      counts.set(e.target, (counts.get(e.target) ?? 0) + 1);
    });
    return counts;
  }, [inputEdges]);

  const nodes = useMemo<EntityNode[]>(
    () =>
      inputNodes
        .flatMap((node) => {
          const position = layout[node.id];
          if (!position) return [];
          return [
            {
              id: node.id,
              type: 'entity' as const,
              position,
              width: NODE_W,
              height: NODE_H,
              measured: { width: NODE_W, height: NODE_H },
              data: {
                node,
                routeCount: routeCounts.get(node.id) ?? 0,
                onRemove:
                  !readOnly && node.deletable !== false ? () => onRemoveNode?.(node.id) : undefined,
                onOpen: onOpenNode ? () => onOpenNode(node.id) : undefined,
              },
              draggable: !readOnly,
              selectable: !readOnly,
              deletable: false,
              selected: selectedNodeIds.has(node.id),
            },
          ];
        })
        .sort((a, b) => a.data.node.name.localeCompare(b.data.node.name)),
    [inputNodes, layout, onOpenNode, onRemoveNode, readOnly, routeCounts, selectedNodeIds],
  );

  const edges = useMemo<RouteFlowEdge[]>(
    () =>
      inputEdges.flatMap((edge) => {
        if (!layout[edge.source] || !layout[edge.target]) return [];
        const tone = edge.status ? statusTone(edge.status) : null;
        const stroke = edgeStroke(tone, edge.warning, selectedEdgeId === edge.id);
        return [
          {
            id: edge.id,
            source: edge.source,
            target: edge.target,
            type: 'route',
            selected: selectedEdgeId === edge.id,
            data: {
              edge: {
                ...edge,
                bend: edge.bend ?? edgeBend(layout, edge.id),
                bendable: !readOnly && edge.bendable !== false,
                deletable: !readOnly && edge.deletable !== false,
              },
              onBend: (k, b) => !readOnly && onBendEdge?.(k, clamp(b, -BEND_LIMIT, BEND_LIMIT)),
              onSelect: (k) => onSelectedEdgeChange?.(k),
              onRemove:
                !readOnly && edge.deletable !== false ? () => onRemoveEdge?.(edge.id) : undefined,
              onOpenFlow,
            },
            markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18, color: stroke },
          },
        ];
      }),
    [
      inputEdges,
      layout,
      onBendEdge,
      onOpenFlow,
      onRemoveEdge,
      onSelectedEdgeChange,
      readOnly,
      selectedEdgeId,
    ],
  );

  const nodeKeys = nodes
    .map((n) => n.id)
    .sort()
    .join('|');
  const viewportKey = viewport
    ? `${Math.round(viewport.x * 100)}:${Math.round(viewport.y * 100)}:${Math.round((viewport.zoom ?? 1) * 1000)}`
    : 'none';
  // Restoring is keyed on the flow identity, the node set, the mode and the
  // requested viewport. Comparing against the last applied key keeps the effect
  // from re-running (and briefly blocking onViewportChange) for unchanged input.
  const restoreKey = `${flowId}:${nodeKeys}:${readOnly}:${viewportKey}`;
  const appliedRestoreKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (appliedRestoreKeyRef.current === restoreKey) return;
    appliedRestoreKeyRef.current = restoreKey;
    if (nodes.length === 0) return;
    const frame = window.requestAnimationFrame(() => {
      restoringRef.current = true;
      const saved = viewportRef.current;
      const savedZoom = saved?.zoom;
      if (saved && typeof savedZoom === 'number' && Number.isFinite(savedZoom) && savedZoom > 0) {
        void setViewportRef.current(
          { x: saved.x, y: saved.y, zoom: clamp(savedZoom, ZOOM_MIN, ZOOM_MAX) },
          { duration: 0 },
        );
      } else {
        void fitViewRef.current({ padding: 0.25, duration: 200, maxZoom: 1.1 });
        if (fitRetryRef.current !== null) window.clearTimeout(fitRetryRef.current);
        fitRetryRef.current = window.setTimeout(() => {
          void fitViewRef.current({ padding: 0.25, duration: 200, maxZoom: 1.1 });
        }, 200);
      }
      if (restoreTimerRef.current !== null) window.clearTimeout(restoreTimerRef.current);
      restoreTimerRef.current = window.setTimeout(() => {
        restoringRef.current = false;
      }, 260);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (fitRetryRef.current !== null) {
        window.clearTimeout(fitRetryRef.current);
        fitRetryRef.current = null;
      }
      // Allow the next setup to restore again (StrictMode re-runs effects on mount).
      appliedRestoreKeyRef.current = null;
    };
  }, [restoreKey, nodes.length]);

  useEffect(() => {
    const element = canvasWrapRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (viewportRef.current) return;
      window.requestAnimationFrame(() => {
        void fitViewRef.current({ padding: 0.25, duration: 0, maxZoom: 1.1 });
      });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => {
      if (restoreTimerRef.current !== null) window.clearTimeout(restoreTimerRef.current);
      if (fitRetryRef.current !== null) window.clearTimeout(fitRetryRef.current);
    },
    [],
  );
  const flowResetKey = `${flowId}:${readOnly}`;
  const [prevFlowResetKey, setPrevFlowResetKey] = useState(flowResetKey);
  if (flowResetKey !== prevFlowResetKey) {
    setPrevFlowResetKey(flowResetKey);
    setSelectedNodeIds(new Set());
    setMenu(null);
  }

  const onNodesChange: OnNodesChange<EntityNode> = useCallback(
    (changes) => {
      if (readOnly) return;
      Array.from(changes).forEach((change: NodeChange<EntityNode>) => {
        if (change.type === 'position' && change.position)
          onMoveNode?.(change.id, { x: change.position.x, y: change.position.y });
        else if (change.type === 'select')
          setSelectedNodeIds((current) => {
            const next = new Set(current);
            if (change.selected) next.add(change.id);
            else next.delete(change.id);
            return next;
          });
      });
    },
    [onMoveNode, readOnly],
  );

  const onEdgesChange: OnEdgesChange<RouteFlowEdge> = useCallback(
    (changes) => {
      if (readOnly) return;
      Array.from(changes).forEach((change: EdgeChange<RouteFlowEdge>) => {
        if (change.type === 'remove') onRemoveEdge?.(change.id);
        if (change.type === 'select' && change.selected) onSelectedEdgeChange?.(change.id);
      });
    },
    [onRemoveEdge, onSelectedEdgeChange, readOnly],
  );

  const isValidConnection = useCallback(
    (connection: Connection | RouteFlowEdge) => {
      if (readOnly) return false;
      const source = nodeById.get(connection.source);
      const target = nodeById.get(connection.target);
      return Boolean(
        source &&
          target &&
          source.kind === 'source' &&
          target.kind === 'sink' &&
          source.enabled !== false &&
          target.enabled !== false,
      );
    },
    [nodeById, readOnly],
  );

  const onConnect = useCallback<OnConnect>(
    (connection) => {
      if (connection.source && connection.target)
        onConnectNodes?.(connection.source, connection.target);
    },
    [onConnectNodes],
  );
  const onDragOver = useCallback((event: ReactDragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);
  const onDrop = useCallback(
    (event: ReactDragEvent) => {
      event.preventDefault();
      if (readOnly) return;
      const key =
        event.dataTransfer.getData('application/ui-flow-node') ||
        event.dataTransfer.getData('text/plain');
      if (!key) return;
      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      onPlaceNode?.(key, { x: point.x - NODE_W / 2, y: point.y - NODE_H / 2 });
    },
    [onPlaceNode, readOnly, screenToFlowPosition],
  );

  function paletteDragStart(event: ReactDragEvent, key: string) {
    event.dataTransfer.setData('application/ui-flow-node', key);
    event.dataTransfer.setData('text/plain', key);
    event.dataTransfer.effectAllowed = 'move';
  }
  function paletteAdd(key: string) {
    if (readOnly) return;
    const item = paletteItems.find((p) => p.key === key);
    if (!item) return;
    const count = nodes.filter((n) => n.data.node.kind === item.kind).length;
    onPlaceNode?.(key, { x: item.kind === 'source' ? SOURCE_X : SINK_X, y: 24 + count * ROW_GAP });
  }
  function openContext(event: MouseEvent | ReactMouseEvent, state: ContextMenuState) {
    event.preventDefault();
    setMenu({ ...state, x: event.clientX, y: event.clientY });
  }

  const query = paletteQuery.trim().toLowerCase();
  const filteredPalette = paletteItems.filter((item) => item.name.toLowerCase().includes(query));
  const paletteSources = filteredPalette.filter((i) => i.kind === 'source');
  const paletteSinks = filteredPalette.filter((i) => i.kind === 'sink');
  const menuEdge = menu?.kind === 'edge' ? inputEdges.find((e) => e.id === menu.id) : undefined;

  return (
    <div className={showPalette ? 'flow-editor' : 'flow-editor flow-editor--full'}>
      {showPalette ? (
        <aside className="flow-palette">
          <div className="flow-palette-header">
            <div>
              <h3 className="text-sm font-semibold text-fg">Components</h3>
              <p className="text-xs text-fg-subtle">Drag onto the canvas to place a node.</p>
            </div>
            <Search size={15} className="shrink-0 text-fg-subtle" aria-hidden />
          </div>
          {/* biome-ignore lint/a11y/noLabelWithoutControl: label wraps the library Input, which renders the native input inside the label */}
          <label className="flow-palette-search">
            <span className="sr-only">Filter components</span>
            <Input
              value={paletteQuery}
              onChange={(e) => setPaletteQuery(e.target.value)}
              placeholder="Filter components"
            />
          </label>
          <div className="flow-palette-section">
            <div className="flow-palette-label">Sources</div>
            {paletteSources.length === 0 ? (
              <p className="flow-palette-empty">No sources configured.</p>
            ) : null}
            {paletteSources.map((item) => (
              // biome-ignore lint/a11y/noStaticElementInteractions: drag-to-canvas is a pointer enhancement; the nested Place button is the keyboard/AT equivalent that adds the same node
              <div
                key={item.key}
                className={`flow-palette-item flow-palette-item--source ${item.enabled === false ? 'is-disabled' : ''}`}
                draggable
                onDragStart={(e) => paletteDragStart(e, item.key)}
                title={`Drag ${item.name} onto the canvas`}
              >
                <span className="min-w-0 flex-1 truncate">{item.name}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Place ${item.name} on canvas`}
                  onClick={() => paletteAdd(item.key)}
                >
                  <Plus size={14} />
                </Button>
              </div>
            ))}
          </div>
          <div className="flow-palette-section">
            <div className="flow-palette-label">Destinations</div>
            {paletteSinks.length === 0 ? (
              <p className="flow-palette-empty">No destinations configured.</p>
            ) : null}
            {paletteSinks.map((item) => (
              // biome-ignore lint/a11y/noStaticElementInteractions: drag-to-canvas is a pointer enhancement; the nested Place button is the keyboard/AT equivalent that adds the same node
              <div
                key={item.key}
                className={`flow-palette-item flow-palette-item--sink ${item.enabled === false ? 'is-disabled' : ''}`}
                draggable
                onDragStart={(e) => paletteDragStart(e, item.key)}
                title={`Drag ${item.name} onto the canvas`}
              >
                <span className="min-w-0 flex-1 truncate">{item.name}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Place ${item.name} on canvas`}
                  onClick={() => paletteAdd(item.key)}
                >
                  <Plus size={14} />
                </Button>
              </div>
            ))}
          </div>
        </aside>
      ) : null}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: HTML5 drag-and-drop target has no ARIA equivalent role; nodes can also be placed from the palette Place buttons without dragging */}
      <div ref={canvasWrapRef} className="flow-canvas-wrap" onDragOver={onDragOver} onDrop={onDrop}>
        <ReactFlow<EntityNode, RouteFlowEdge>
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          isValidConnection={isValidConnection}
          onNodeDoubleClick={(_e, node) => onOpenNode?.(node.id)}
          onNodeContextMenu={(e, node) => {
            setSelectedNodeIds(new Set([node.id]));
            openContext(e, { x: 0, y: 0, kind: 'node', id: node.id });
          }}
          onEdgeContextMenu={(e, edge) => {
            onSelectedEdgeChange?.(edge.id);
            openContext(e, { x: 0, y: 0, kind: 'edge', id: edge.id });
          }}
          onPaneContextMenu={(e) => openContext(e, { x: 0, y: 0, kind: 'pane' })}
          onPaneClick={() => {
            setSelectedNodeIds(new Set());
            onSelectedEdgeChange?.(null);
            setMenu(null);
          }}
          onMoveEnd={(_e, next) => {
            if (restoringRef.current) return;
            onViewportChange?.({ x: next.x, y: next.y, zoom: next.zoom });
          }}
          deleteKeyCode={readOnly ? null : ['Backspace', 'Delete']}
          nodesConnectable={!readOnly}
          elementsSelectable={!readOnly}
          fitView={false}
          minZoom={ZOOM_MIN}
          maxZoom={ZOOM_MAX}
          proOptions={{ hideAttribution: true }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={18}
            size={1.2}
            color={graphSemanticColor('grid', 'hsl(215 14% 75%)')}
          />
          <Controls showInteractive={false} position="bottom-left">
            {!readOnly ? (
              <ControlButton aria-label="Tidy up" title="Tidy up" onClick={() => onAutoLayout?.()}>
                <LayoutGrid size={16} />
              </ControlButton>
            ) : null}
          </Controls>
          <MiniMap
            pannable
            zoomable
            position="bottom-right"
            maskColor={`hsl(${graphTokenValue('--bg-inset', '222 18% 18%')} / 0.65)`}
            nodeColor={(node) =>
              (node as EntityNode).data.node.kind === 'source'
                ? graphSemanticColor('brand-port', 'hsl(220 90% 60%)')
                : graphColor('--success-500', 'hsl(142 70% 40%)')
            }
          />
        </ReactFlow>
        {nodes.length === 0 ? (
          <div className="flow-empty">
            <div className="flow-empty-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="5" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="19" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="5" cy="18" r="2.5" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="M7.5 6h4a3 3 0 0 1 3 3v.5M7.5 18h4a3 3 0 0 0 3-3v-.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
            <p className="font-medium">{emptyTitle}</p>
            <p className="text-sm">{emptyDescription}</p>
          </div>
        ) : null}
        {menu && !readOnly ? (
          <ContextMenu state={menu} onClose={() => setMenu(null)}>
            {menu.kind === 'node' ? (
              <>
                <MenuItem
                  onSelect={() => {
                    if (menu.id) onOpenNode?.(menu.id);
                  }}
                >
                  Configure
                </MenuItem>
                <MenuSeparator />
                <MenuItem
                  variant="danger"
                  onSelect={() => {
                    if (menu.id) onRemoveNode?.(menu.id);
                  }}
                >
                  <Trash size={14} /> Remove from flow
                </MenuItem>
              </>
            ) : null}
            {menu.kind === 'edge' ? (
              <>
                <MenuItem
                  disabled={!menuEdge || (menuEdge.bend ?? 0) === 0}
                  onSelect={() => {
                    if (menu.id) onBendEdge?.(menu.id, 0);
                  }}
                >
                  Reset bend
                </MenuItem>
                {(menuEdge?.relatedFlows ?? []).map((flow) => (
                  <MenuItem key={String(flow.id)} onSelect={() => onOpenFlow?.(flow.id)}>
                    Open flow: {flow.name}
                  </MenuItem>
                ))}
                <MenuSeparator />
                <MenuItem
                  variant="danger"
                  onSelect={() => {
                    if (menu.id) onRemoveEdge?.(menu.id);
                  }}
                >
                  <Trash size={14} /> Delete route
                </MenuItem>
              </>
            ) : null}
            {menu.kind === 'pane' ? (
              <>
                <MenuItem onSelect={() => onAutoLayout?.()}>
                  <LayoutGrid size={14} /> Auto-layout
                </MenuItem>
                <MenuItem
                  onSelect={() => {
                    restoringRef.current = true;
                    void fitView({ padding: 0.25, duration: 200 }).then(() => {
                      restoringRef.current = false;
                    });
                  }}
                >
                  <Crosshair size={14} /> Fit to view
                </MenuItem>
              </>
            ) : null}
          </ContextMenu>
        ) : null}
      </div>
    </div>
  );
}

export function FlowCanvas(props: FlowCanvasProps) {
  return (
    <ReactFlowProvider>
      <FlowCanvasInner {...props} />
    </ReactFlowProvider>
  );
}

export { VIEW_KEY };
