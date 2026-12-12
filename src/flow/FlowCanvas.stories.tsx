import type { Meta, StoryObj } from '@storybook/react-vite';
import { Database, HardDrive } from 'lucide-react';
import { FlowCanvas, type FlowCanvasEdge, type FlowCanvasNode } from './FlowCanvas';
import type { FlowPosition } from './model';

// FlowCanvas wraps itself in ReactFlowProvider, so stories need no extra
// provider decorator; the router/page shell is not part of the canvas.
const nodes: FlowCanvasNode[] = [
  {
    id: 'src:1',
    kind: 'source',
    name: 'Postgres',
    typeLabel: 'Database',
    detailLabel: 'orders',
    enabled: true,
    icon: <Database size={18} />,
  },
  {
    id: 'sink:archive',
    kind: 'sink',
    name: 'S3 archive',
    typeLabel: 'Object storage',
    enabled: true,
    icon: <HardDrive size={18} />,
  },
];

const layout: Record<string, FlowPosition> = {
  'src:1': { x: 40, y: 24 },
  'sink:archive': { x: 520, y: 24 },
};

const activeEdge: FlowCanvasEdge = {
  id: '1::archive',
  source: 'src:1',
  target: 'sink:archive',
  status: 'active',
  tooltip: 'orders → archive',
};

const warningEdge: FlowCanvasEdge = {
  ...activeEdge,
  warning: 'Destination is unreachable',
  warningShort: 'down',
};

const meta = {
  title: 'Flow/FlowCanvas',
  component: FlowCanvas,
  parameters: { layout: 'fullscreen' },
  decorators: [(Story) => <div className="p-6">{Story()}</div>],
  args: { nodes: [], edges: [], layout: {} },
} satisfies Meta<typeof FlowCanvas>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const WithRoutes: Story = {
  args: {
    nodes,
    edges: [activeEdge],
    layout,
    paletteItems: [
      { key: 'src:1', kind: 'source', name: 'Postgres' },
      { key: 'sink:archive', kind: 'sink', name: 'S3 archive' },
    ],
  },
};

export const ReadOnly: Story = {
  args: {
    nodes,
    edges: [activeEdge],
    layout,
    readOnly: true,
    showPalette: false,
  },
};

export const WarningRoute: Story = {
  args: {
    nodes,
    edges: [warningEdge],
    layout,
    showPalette: false,
  },
};
