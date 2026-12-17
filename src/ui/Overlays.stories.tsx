import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Badge } from './Badge';
import { Button } from './Button';
import { Card } from './Card';
import { type Column, DataTable } from './DataTable';
import { Overlay } from './Overlay';
import { Slideover } from './Slideover';
import { Tabs } from './Tabs';

interface PlaylistRow {
  id: string;
  number: number;
  title: string;
  artist: string;
  album: string;
  duration: string;
  matched: boolean;
}

const playlistRows: PlaylistRow[] = [
  {
    id: 'track-1',
    number: 1,
    title: 'Midnight City',
    artist: 'M83',
    album: 'Hurry Up, We’re Dreaming',
    duration: '4:03',
    matched: true,
  },
  {
    id: 'track-2',
    number: 2,
    title: 'A Moment Apart',
    artist: 'ODESZA',
    album: 'A Moment Apart',
    duration: '3:54',
    matched: true,
  },
  {
    id: 'track-3',
    number: 3,
    title: 'Open Eye Signal',
    artist: 'Jon Hopkins',
    album: 'Immunity',
    duration: '7:48',
    matched: false,
  },
];

const playlistColumns: Column<PlaylistRow>[] = [
  { id: 'number', header: '#', cell: (row) => row.number, className: 'w-10 text-center' },
  { id: 'title', header: 'Title', cell: (row) => row.title, sortable: true },
  { id: 'artist', header: 'Artist', cell: (row) => row.artist, sortable: true },
  { id: 'album', header: 'Album', cell: (row) => row.album, sortable: true },
  { id: 'duration', header: 'Duration', cell: (row) => row.duration },
  {
    id: 'status',
    header: 'Status',
    cell: (row) => (
      <Badge variant={row.matched ? 'success' : 'warning'}>
        {row.matched ? 'Matched' : 'Needs match'}
      </Badge>
    ),
  },
];

const meta = {
  title: 'UI/Overlays',
  component: Overlay,
  args: {
    isOpen: true,
    onClose: () => {},
    title: 'Overlay title',
    children: <p className="text-sm text-fg-muted">Overlay content goes here.</p>,
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Overlay>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BareOverlay: Story = {
  name: 'Overlay',
  args: {
    panelClassName:
      'fixed inset-4 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-full max-w-md bg-bg-surface rounded-lg shadow-lg flex flex-col',
  },
};

export const SlideoverStory: Story = {
  name: 'Slideover',
  args: { panelClassName: '' },
  render: () => <SlideoverShowcase />,
};

function SlideoverShowcase() {
  const [open, setOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('plex');
  const [replayQueued, setReplayQueued] = useState(false);

  return (
    <div className="min-h-dvh bg-bg-app p-6">
      <main className="mx-auto max-w-4xl space-y-6">
        <div>
          <p className="text-caption font-medium uppercase tracking-wide text-fg-muted">
            Playlist sync
          </p>
          <h1 className="mt-1 text-page-title text-fg">Recent syncs</h1>
          <p className="mt-1 text-small text-fg-muted">
            Review matched tracks and resolve items that need attention.
          </p>
        </div>
        <Card variant="bordered" padding="none">
          <div className="flex items-center justify-between gap-4 border-b border-border p-card">
            <div>
              <p className="font-medium text-fg">Morning Focus Mix</p>
              <p className="mt-1 text-small text-fg-muted">YouTube Music → Plex · 2 min ago</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
              View tracks
            </Button>
          </div>
          <div className="flex items-center justify-between gap-4 p-card">
            <div>
              <p className="font-medium text-fg">Late Night Drive</p>
              <p className="mt-1 text-small text-fg-muted">YouTube Music → Jellyfin · 8 min ago</p>
            </div>
            <Badge variant="success">Synced</Badge>
          </div>
        </Card>
      </main>

      <Slideover
        isOpen={open}
        onClose={() => setOpen(false)}
        size="lg"
        title="Morning Focus Mix"
        subtitle="Source: YouTube Music"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setReplayQueued(true)}
              disabled={replayQueued}
            >
              {replayQueued ? 'Sync queued' : 'Sync again'}
            </Button>
            <Button onClick={() => setOpen(false)}>Done</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Tabs
            tabs={[
              { id: 'plex', label: 'Plex' },
              { id: 'history', label: 'History' },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
          {activeTab === 'plex' ? (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-small text-fg-muted">Matched: 18 | Failed: 2 | Total: 20</p>
                <Button variant="secondary" size="sm">
                  Open in Plex ↗
                </Button>
              </div>
              <DataTable
                columns={playlistColumns}
                data={playlistRows}
                keyExtractor={(row) => row.id}
                caption="Playlist track matches"
                renderCard={(row) => (
                  <div className="space-y-1 px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 break-words text-small font-medium text-fg">
                        {row.number}. {row.title}
                      </p>
                      <Badge variant={row.matched ? 'success' : 'warning'}>
                        {row.matched ? 'Matched' : 'Needs match'}
                      </Badge>
                    </div>
                    <p className="break-words text-caption text-fg-muted">
                      {row.artist} · {row.album} · {row.duration}
                    </p>
                  </div>
                )}
              />
            </>
          ) : (
            <div className="space-y-3 py-2">
              <p className="text-small font-medium text-fg">Sync completed · Today, 10:42</p>
              <p className="text-small text-fg-muted">18 tracks matched; 2 need attention.</p>
            </div>
          )}
        </div>
      </Slideover>
    </div>
  );
}
