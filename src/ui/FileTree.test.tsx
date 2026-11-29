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
    render(<FileTree files={[]} emptyLabel="Nothing imported yet" />);
    expect(screen.getByText('Nothing imported yet')).toBeInTheDocument();
  });
});
