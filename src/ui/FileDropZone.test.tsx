import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FileDropZone } from './FileDropZone';

function getDropZone(title: string): HTMLElement {
  const zone = screen.getByText(title).closest('label');
  if (!zone) throw new Error(`Expected "${title}" to be inside a drop zone label`);
  return zone;
}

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
    const zone = getDropZone('Upload bundle');
    const zip = new File(['zip'], 'skill.zip', { type: 'application/zip' });
    const markdown = new File(['md'], 'SKILL.md', { type: 'text/markdown' });
    const large = new File(['a'.repeat(11)], 'big.zip', { type: 'application/zip' });

    fireEvent.drop(zone, { dataTransfer: { files: [zip, markdown, large] } });

    expect(onFiles).toHaveBeenCalledWith([zip]);
    expect(onReject).toHaveBeenCalledWith(markdown, 'type');
    expect(onReject).toHaveBeenCalledWith(large, 'size');
  });

  it('passes only the first file when multiple is false', () => {
    const onFiles = vi.fn();
    render(<FileDropZone onFiles={onFiles} title="Upload one" />);
    const zone = getDropZone('Upload one');
    const first = new File(['one'], 'one.md', { type: 'text/markdown' });
    const second = new File(['two'], 'two.md', { type: 'text/markdown' });

    fireEvent.drop(zone, { dataTransfer: { files: [first, second] } });

    expect(onFiles).toHaveBeenCalledWith([first]);
  });

  it('filters by wildcard and exact MIME types', () => {
    const onFiles = vi.fn();
    const onReject = vi.fn();
    const view = render(
      <FileDropZone
        onFiles={onFiles}
        onReject={onReject}
        accept="image/*"
        multiple
        title="Upload image"
      />,
    );
    const imageZone = getDropZone('Upload image');
    const png = new File(['png'], 'pic.png', { type: 'image/png' });
    const pdf = new File(['pdf'], 'doc.pdf', { type: 'application/pdf' });

    fireEvent.drop(imageZone, { dataTransfer: { files: [png, pdf] } });
    expect(onFiles).toHaveBeenCalledWith([png]);
    expect(onReject).toHaveBeenCalledWith(pdf, 'type');
    view.unmount();

    render(
      <FileDropZone
        onFiles={onFiles}
        onReject={onReject}
        accept="application/pdf"
        multiple
        title="Upload PDF"
      />,
    );
    const pdfZone = getDropZone('Upload PDF');
    fireEvent.drop(pdfZone, { dataTransfer: { files: [pdf, png] } });
    expect(onFiles).toHaveBeenLastCalledWith([pdf]);
    expect(onReject).toHaveBeenLastCalledWith(png, 'type');
  });

  it('does not fire callbacks for drops while disabled', () => {
    const onFiles = vi.fn();
    const onReject = vi.fn();
    render(<FileDropZone onFiles={onFiles} onReject={onReject} disabled title="Disabled upload" />);
    const zone = getDropZone('Disabled upload');
    const file = new File(['hello'], 'hello.md', { type: 'text/markdown' });

    fireEvent.drop(zone, { dataTransfer: { files: [file] } });

    expect(onFiles).not.toHaveBeenCalled();
    expect(onReject).not.toHaveBeenCalled();
  });

  it('uses the border-focus token for its focus-within ring', () => {
    render(<FileDropZone onFiles={vi.fn()} title="Focus upload" />);
    const zone = getDropZone('Focus upload');
    expect(zone.className).toContain('focus-within:border-border-focus');
    expect(zone.className).toContain('focus-within:ring-border-focus');
    expect(zone.className).not.toContain('focus-within:border-accent-500');
    expect(zone.className).not.toContain('focus-within:ring-accent-500');
  });

  it('keeps the picker disabled while busy', () => {
    render(<FileDropZone onFiles={vi.fn()} disabled title="Busy" />);
    expect(screen.getByLabelText('Busy')).toBeDisabled();
  });
});
