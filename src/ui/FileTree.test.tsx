import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FileTree, formatFileSize } from './FileTree';

describe('FileTree', () => {
  const files = [
    { path: 'SKILL.md', size: 120 },
    { path: 'references/checklist.md', size: 2400 },
    { path: 'references/deep/note.md', size: 10 },
  ];

  it('builds nested directories and reports selection', () => {
    const onSelect = vi.fn();
    render(<FileTree files={files} onSelect={onSelect} />);

    expect(screen.getByRole('tree')).toBeInTheDocument();
    expect(screen.getByRole('treeitem', { name: /references/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    fireEvent.click(screen.getByRole('treeitem', { name: /checklist.md/ }));
    expect(onSelect).toHaveBeenCalledWith(files[1]);
  });

  it('collapses and expands a directory with pointer and keyboard', () => {
    render(<FileTree files={files} />);
    const directory = screen.getByRole('treeitem', { name: /references/ });

    fireEvent.click(directory);
    expect(directory).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('checklist.md')).not.toBeInTheDocument();

    fireEvent.keyDown(directory, { key: 'ArrowRight' });
    expect(directory).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('checklist.md')).toBeInTheDocument();

    fireEvent.keyDown(directory, { key: 'ArrowLeft' });
    expect(directory).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('checklist.md')).not.toBeInTheDocument();
  });

  it('activates a focused file row with Enter and Space', () => {
    const onSelect = vi.fn();
    render(<FileTree files={files} onSelect={onSelect} />);
    const row = screen.getByRole('treeitem', { name: /checklist.md/ });

    fireEvent.keyDown(row, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenLastCalledWith(files[1]);

    fireEvent.keyDown(row, { key: ' ' });
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenLastCalledWith(files[1]);
  });

  it('does not select the row when the remove button is clicked', () => {
    const onSelect = vi.fn();
    const onRemove = vi.fn();
    render(<FileTree files={files} onSelect={onSelect} onRemove={onRemove} />);

    fireEvent.click(screen.getByRole('button', { name: 'Remove SKILL.md' }));

    expect(onRemove).toHaveBeenCalledWith(files[0]);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('marks the selectedPath row as aria-selected', () => {
    render(<FileTree files={files} selectedPath="references/checklist.md" />);
    expect(screen.getByRole('treeitem', { name: /checklist.md/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('treeitem', { name: /SKILL.md/ })).toHaveAttribute(
      'aria-selected',
      'false',
    );
  });

  it('re-expands directories when the file set is replaced', () => {
    const view = render(<FileTree files={files} />);
    const directory = screen.getByRole('treeitem', { name: /references/ });
    fireEvent.click(directory);
    expect(directory).toHaveAttribute('aria-expanded', 'false');

    view.rerender(
      <FileTree
        files={[
          { path: 'references/new-note.md', size: 5 },
          { path: 'src/index.ts', size: 10 },
        ]}
      />,
    );

    expect(screen.getByRole('treeitem', { name: /references/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByText('new-note.md')).toBeInTheDocument();
    expect(screen.getByText('index.ts')).toBeInTheDocument();
  });

  it('offers removal with an explicit accessible label', () => {
    const onRemove = vi.fn();
    render(<FileTree files={files} onRemove={onRemove} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove SKILL.md' }));
    expect(onRemove).toHaveBeenCalledWith(files[0]);
  });

  it('formats sizes and shows the empty state', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(1024)).toBe('1.0 KB');
    expect(formatFileSize(10240)).toBe('10 KB');
    expect(formatFileSize(1024 * 1024)).toBe('1.0 MB');
    expect(formatFileSize(10 * 1024 * 1024)).toBe('10 MB');
    expect(formatFileSize(1024 * 1024 * 1024)).toBe('1.0 GB');
    expect(formatFileSize(12 * 1024 * 1024 * 1024)).toBe('12 GB');
    render(<FileTree files={[]} emptyLabel="Nothing imported yet" />);
    expect(screen.getByText('Nothing imported yet')).toBeInTheDocument();
  });

  it('uses compact semantic row sizing', () => {
    render(<FileTree files={files} />);
    const fileRow = screen.getByRole('treeitem', { name: /checklist.md/ });
    const directory = screen.getByRole('treeitem', { name: /references/ });

    expect(fileRow).toHaveClass('rounded-md', 'min-h-8');
    expect(directory).toHaveClass('rounded-md', 'min-h-8');
  });
});
