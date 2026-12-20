/** One tone vocabulary shared by Badge, Alert and status surfaces. */
export type SemanticTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export const SEMANTIC_TONES: readonly SemanticTone[] = [
  'neutral',
  'info',
  'success',
  'warning',
  'danger',
];

export const toneSurfaceStyles: Record<SemanticTone, string> = {
  neutral: 'bg-bg-muted text-fg-muted border-border',
  info: 'bg-accent-500/10 text-accent-700 border-accent-500/20',
  success: 'bg-success-500/10 text-success-700 border-success-500/20',
  warning: 'bg-warning-500/10 text-warning-700 border-warning-500/20',
  danger: 'bg-danger-500/10 text-danger-700 border-danger-500/20',
};

export function normalizeTone(tone: string | undefined | null): SemanticTone {
  if (tone === 'error') return 'danger';
  if (tone === 'warn') return 'warning';
  if (tone === 'info' || tone === 'success' || tone === 'warning' || tone === 'danger') return tone;
  return 'neutral';
}
