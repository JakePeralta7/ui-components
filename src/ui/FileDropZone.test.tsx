import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FileDropZone } from './FileDropZone';

describe('FileDropZone', () => {
  it('passes picked files through and resets the input', () => {
    const onFiles = vi.fn();
    render(<FileDropZone onFiles={onFiles} title="Upload skill" />);

    const input = screen.getByLabelText('Upload skill');
    const file = new File(['hello'], 'SKILL.md', { type: 'text/markdown' });
    fireEvent.change(input, { target: { files: [file] } });

    expect(onFiles).toHaveBeenCalledWith([file]);
    expect(input).toHaveProperty('value', '');
  });

  it('filters dropped files by extension and size', () => {
    const onFiles = vi.fn();
    const onReject = vi.fn();
    render(
      <FileDropZone
        onFiles={onFiles}
        onReject={onReject}
        accept=".zip"
        maxSizeBytes={10}
        multiple
        title="Upload bundle"
      />,
    );
    const zone = screen.getByText('Upload bundle').closest('label')!;
    const zip = new File(['zip'], 'skill.zip', { type: 'application/zip' });
    const markdown = new File(['md'], 'SKILL.md', { type: 'text/markdown' });
    const large = new File(['a'.repeat(11)], 'big.zip', { type: 'application/zip' });

    fireEvent.drop(zone, { dataTransfer: { files: [zip, markdown, large] } });

    expect(onFiles).toHaveBeenCalledWith([zip]);
    expect(onReject).toHaveBeenCalledWith(markdown, 'type');
    expect(onReject).toHaveBeenCalledWith(large, 'size');
  });

  it('keeps the picker disabled while busy', () => {
    render(<FileDropZone onFiles={vi.fn()} disabled title="Busy" />);
    expect(screen.getByLabelText('Busy')).toBeDisabled();
  });
});
