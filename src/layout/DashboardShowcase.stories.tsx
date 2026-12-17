import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Database,
  Ellipsis,
  LayoutDashboard,
  Plus,
  Radio,
  ShieldCheck,
  Workflow,
  Zap,
} from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { ReactRouterUiProvider } from '../adapters/react-router';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card, CardBody, CardHeader } from '../ui/Card';
import { type Column, DataTable } from '../ui/DataTable';
import { AppLayout } from './AppLayout';
import { PageLayout } from './PageLayout';

interface SourceRow {
  id: string;
  name: string;
  detail: string;
  status: 'Healthy' | 'Delayed' | 'Paused';
  events: string;
  change: string;
}

const sources: SourceRow[] = [
  {
    id: '1',
    name: 'Plex webhooks',
    detail: 'Webhook · Updated 2 min ago',
    status: 'Healthy',
    events: '12,842',
    change: '+8.2%',
  },
  {
    id: '2',
    name: 'Living room sensors',
    detail: 'MQTT · Updated 4 min ago',
    status: 'Healthy',
    events: '8,291',
    change: '+3.1%',
  },
  {
    id: '3',
    name: 'Archive import',
    detail: 'Scheduled · Updated 18 min ago',
    status: 'Delayed',
    events: '1,430',
    change: '-1.4%',
  },
];

const sourceColumns: Column<SourceRow>[] = [
  {
    id: 'name',
    header: 'Source',
    cell: (row) => (
      <div className="min-w-0">
        <p className="font-medium text-fg">{row.name}</p>
        <p className="mt-0.5 text-caption text-fg-muted">{row.detail}</p>
      </div>
    ),
  },
  {
    id: 'status',
    header: 'Status',
    cell: (row) => (
      <Badge variant={row.status === 'Healthy' ? 'success' : 'warning'}>{row.status}</Badge>
    ),
  },
  {
    id: 'events',
    header: 'Events',
    cell: (row) => (
      <div>
        <p className="font-medium tabular-nums text-fg">{row.events}</p>
        <p
          className={`mt-0.5 text-caption tabular-nums ${row.change.startsWith('+') ? 'text-success-600' : 'text-fg-muted'}`}
        >
          {row.change} this week
        </p>
      </div>
    ),
  },
];

const trendBars = [
  { id: 'day-1', height: 'h-5', accent: false },
  { id: 'day-2', height: 'h-8', accent: false },
  { id: 'day-3', height: 'h-6', accent: false },
  { id: 'day-4', height: 'h-10', accent: false },
  { id: 'day-5', height: 'h-7', accent: false },
  { id: 'day-6', height: 'h-12', accent: false },
  { id: 'day-7', height: 'h-9', accent: false },
  { id: 'day-8', height: 'h-14', accent: false },
  { id: 'day-9', height: 'h-10', accent: false },
  { id: 'day-10', height: 'h-16', accent: false },
  { id: 'day-11', height: 'h-12', accent: false },
  { id: 'day-12', height: 'h-20', accent: true },
  { id: 'day-13', height: 'h-14', accent: true },
  { id: 'day-14', height: 'h-24', accent: true },
];

function MetricCard({
  label,
  value,
  detail,
  trend,
  icon: Icon,
  positive = true,
}: {
  label: string;
  value: string;
  detail: string;
  trend: string;
  icon: typeof Activity;
  positive?: boolean;
}) {
  const TrendIcon = positive ? ArrowUpRight : ArrowDownRight;
  return (
    <Card variant="bordered" padding="md" className="flex min-w-0 flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-small font-medium text-fg-muted">{label}</p>
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-accent-50 text-accent-700">
          <Icon size={17} aria-hidden="true" />
        </span>
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-2xl font-semibold tracking-tight tabular-nums text-fg">{value}</p>
          <p className="mt-1 text-caption text-fg-muted">{detail}</p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-caption font-medium ${positive ? 'bg-success-50 text-success-700' : 'bg-bg-muted text-fg-muted'}`}
        >
          <TrendIcon size={13} aria-hidden="true" />
          {trend}
        </span>
      </div>
    </Card>
  );
}

function HealthRow({
  icon: Icon,
  label,
  detail,
}: {
  icon: typeof Database;
  label: string;
  detail: string;
}) {
  return (
    <div className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-bg-muted text-fg-muted">
        <Icon size={16} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-small font-medium text-fg">{label}</p>
        <p className="truncate text-caption text-fg-muted">{detail}</p>
      </div>
      <Badge variant="success">Operational</Badge>
    </div>
  );
}

function Dashboard() {
  return (
    <PageLayout
      title="Overview"
      subtitle="A clear view of what’s moving through your workspace."
      maxWidth="xl"
      actions={
        <>
          <Button variant="secondary" size="sm" startIcon={<Clock3 size={15} />}>
            Last 7 days
          </Button>
          <Button size="sm" startIcon={<Plus size={15} />}>
            Add source
          </Button>
        </>
      }
    >
      <div className="space-y-8 pb-8">
        <section
          aria-label="Workspace metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <MetricCard
            label="Events processed"
            value="24,816"
            detail="Across 8 active sources"
            trend="12.8%"
            icon={Activity}
          />
          <MetricCard
            label="Healthy sources"
            value="7 / 8"
            detail="One needs a quick look"
            trend="1 delayed"
            icon={Radio}
            positive={false}
          />
          <MetricCard
            label="Delivery rate"
            value="99.4%"
            detail="Last 7 days"
            trend="2.4%"
            icon={Zap}
          />
          <MetricCard
            label="Active workflows"
            value="12"
            detail="All destinations connected"
            trend="2 new"
            icon={Workflow}
          />
        </section>

        <section
          aria-label="Activity and system health"
          className="grid grid-cols-1 gap-5 xl:grid-cols-3"
        >
          <Card variant="bordered" padding="none" className="min-w-0 xl:col-span-2">
            <CardHeader
              title="Recent sources"
              description="The latest activity across your connected sources."
              actions={
                <Button variant="ghost" size="sm" endIcon={<Ellipsis size={16} />}>
                  More
                </Button>
              }
            />
            <CardBody className="pt-4">
              <DataTable
                columns={sourceColumns}
                data={sources}
                keyExtractor={(row) => row.id}
                caption="Recent sources and event activity"
                density="compact"
              />
              <a
                href="#all-sources"
                className="focus-ring mt-4 inline-flex items-center gap-1 rounded-sm text-small font-medium text-accent-700 hover:underline"
              >
                View all sources <span aria-hidden="true">→</span>
              </a>
            </CardBody>
          </Card>

          <Card variant="bordered" padding="none" className="min-w-0">
            <CardHeader
              title="System health"
              description="Everything is connected and running."
              actions={
                <span className="inline-flex items-center gap-1.5 text-caption font-medium text-success-700">
                  <CheckCircle2 size={15} aria-hidden="true" /> All systems normal
                </span>
              }
            />
            <CardBody className="divide-y divide-border pt-4">
              <HealthRow icon={Database} label="Event store" detail="Responding in 24 ms" />
              <HealthRow icon={Workflow} label="Delivery workers" detail="4 workers online" />
              <HealthRow
                icon={ShieldCheck}
                label="Access controls"
                detail="Last checked just now"
              />
            </CardBody>
          </Card>
        </section>

        <Card variant="bordered" padding="none">
          <CardHeader
            title="Event volume"
            description="A steady view of activity over the past two weeks."
            actions={<Badge variant="info">Live</Badge>}
          />
          <CardBody className="pt-5">
            <div
              role="img"
              aria-label="Bar chart showing event volume trending upward over the past two weeks"
              className="flex h-28 items-end gap-2 sm:h-36"
            >
              {trendBars.map((bar) => (
                <div key={bar.id} className="flex h-full flex-1 items-end">
                  <div
                    className={`w-full rounded-t-sm ${bar.accent ? 'bg-accent-500' : 'bg-accent-100'} ${bar.height}`}
                  />
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-between text-caption text-fg-muted">
              <span>Jun 1</span>
              <span>Jun 7</span>
              <span>Today</span>
            </div>
          </CardBody>
        </Card>
      </div>
    </PageLayout>
  );
}

const meta = {
  title: 'Showcase/Operations dashboard',
  component: AppLayout,
  args: {
    items: [
      { path: '/', label: 'Overview', icon: LayoutDashboard },
      { path: '/sources', label: 'Sources', icon: Radio },
      { path: '/activity', label: 'Activity', icon: Activity },
      { path: '/workflows', label: 'Workflows', icon: Workflow },
    ],
    brand: (
      <span className="grid size-8 place-items-center rounded-lg bg-accent-500 text-accent-fg">
        <Zap size={17} aria-hidden="true" />
      </span>
    ),
    title: 'Relay',
    subtitle: 'Workspace',
    user: 'Alex Morgan',
    children: <Dashboard />,
  },
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/']}>
        <ReactRouterUiProvider>
          <div className="h-dvh bg-bg-app">{Story()}</div>
        </ReactRouterUiProvider>
      </MemoryRouter>
    ),
  ],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AppLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
