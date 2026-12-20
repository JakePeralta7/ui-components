import { ChevronRight, X } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useMemo, useState } from 'react';
import { cn } from '../lib/cn';

export interface FileTreeFile {
  /** Relative path using forward slashes; nested paths create directories. */
  path: string;
  size?: number;
}

interface TreeNode {
  name: string;
  path: string;
  children: TreeNode[];
  file?: FileTreeFile;
}

export interface FileTreeProps {
  files: FileTreeFile[];
  selectedPath?: string | null;
  onSelect?: (file: FileTreeFile) => void;
  onRemove?: (file: FileTreeFile) => void;
  emptyLabel?: ReactNode;
  className?: string;
}

/** Human-readable size for file lists and import previews. */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 ? value.toFixed(0) : value.toFixed(1)} ${units[unit]}`;
}

function buildTree(files: FileTreeFile[]): TreeNode {
  const root: TreeNode = { name: '', path: '', children: [] };
  for (const file of files) {
    const parts = file.path.split('/').filter(Boolean);
    let node = root;
    parts.forEach((part, index) => {
      const isFile = index === parts.length - 1;
      let child = node.children.find(
        (candidate) => candidate.name === part && Boolean(candidate.file) === isFile,
      );
      if (!child) {
        child = {
          name: part,
          path: parts.slice(0, index + 1).join('/'),
          children: [],
        };
        node.children.push(child);
      }
      if (isFile) child.file = file;
      node = child;
    });
  }
  const sortNodes = (node: TreeNode) => {
    node.children.sort((a, b) => {
      if (Boolean(a.file) !== Boolean(b.file)) return a.file ? 1 : -1;
      return a.name.localeCompare(b.name);
    });
    node.children.forEach(sortNodes);
  };
  sortNodes(root);
  return root;
}

function directoryPaths(node: TreeNode): string[] {
  return node.children.flatMap((child) =>
    child.file ? [] : [child.path, ...directoryPaths(child)],
  );
}

/** Expandable tree of relative file paths with optional selection and removal. */
export function FileTree({
  files,
  selectedPath,
  onSelect,
  onRemove,
  emptyLabel = 'No files',
  className = '',
}: FileTreeProps) {
  const root = useMemo(() => buildTree(files), [files]);
  const filesKey = files.map((file) => file.path).join('\u0000');
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(directoryPaths(root)));

  // Re-expand when the reviewed file set is replaced by a new import.
  const [prevFilesKey, setPrevFilesKey] = useState(filesKey);
  if (filesKey !== prevFilesKey) {
    setPrevFilesKey(filesKey);
    setExpanded(new Set(directoryPaths(root)));
  }

  const toggle = (path: string) => {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const item = (event.target as HTMLElement).closest<HTMLElement>('[role="treeitem"]');
    const path = item?.dataset.path;
    if (!item || !path || item.getAttribute('aria-expanded') === null) return;
    const open = expanded.has(path);
    if ((event.key === 'ArrowRight' && !open) || (event.key === 'ArrowLeft' && open)) {
      event.preventDefault();
      toggle(path);
    }
  };

  const renderNode = (node: TreeNode): ReactNode => {
    if (node.file) {
      const file = node.file;
      return (
        // The row itself is the treeitem so the remove button can stay inside
        // it; a sibling button would otherwise become an unallowed child of
        // the tree (axe aria-required-children) after the div rewrite.
        <div
          key={node.path}
          role="treeitem"
          data-path={file.path}
          aria-selected={selectedPath === file.path}
          tabIndex={0}
          onClick={() => onSelect?.(file)}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onSelect?.(file);
            }
          }}
          className={cn(
            'focus-ring flex min-h-8 min-w-0 items-center gap-1 rounded-md transition-colors duration-fast hover:bg-bg-muted',
            selectedPath === file.path && 'bg-bg-muted text-fg',
          )}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1 text-small">
            <span className="truncate">{node.name}</span>
            {file.size !== undefined ? (
              <span className="ms-auto shrink-0 text-caption text-fg-faint tabular-nums">
                {formatFileSize(file.size)}
              </span>
            ) : null}
          </span>
          {onRemove ? (
            <button
              type="button"
              aria-label={`Remove ${file.path}`}
              onClick={(event) => {
                event.stopPropagation();
                onRemove(file);
              }}
              className="focus-ring rounded-md p-1 text-fg-subtle transition-colors duration-fast hover:bg-danger-500/10 hover:text-danger-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      );
    }

    const open = expanded.has(node.path);
    return (
      <div key={node.path} role="none">
        <button
          type="button"
          role="treeitem"
          data-path={node.path}
          aria-expanded={open}
          onClick={() => toggle(node.path)}
          className="focus-ring flex min-h-8 w-full items-center gap-1 rounded-md px-2 py-1 text-start text-small text-fg-muted transition-colors duration-fast hover:bg-bg-muted"
        >
          <ChevronRight
            className={cn('h-3.5 w-3.5 shrink-0 transition-transform', open && 'rotate-90')}
            aria-hidden="true"
          />
          <span className="truncate">{node.name}</span>
        </button>
        {open ? (
          // biome-ignore lint/a11y/useSemanticElements: this group is the ARIA tree container for child treeitems; a fieldset would break the tree pattern
          <div role="group" className="ms-4 border-s border-border/60 ps-2">
            {node.children.map(renderNode)}
          </div>
        ) : null}
      </div>
    );
  };

  if (files.length === 0) {
    return <p className={cn('text-small text-fg-muted', className)}>{emptyLabel}</p>;
  }

  return (
    <div
      role="tree"
      aria-label="Files"
      onKeyDown={handleKeyDown}
      className={cn('space-y-0.5', className)}
    >
      {root.children.map(renderNode)}
    </div>
  );
}
