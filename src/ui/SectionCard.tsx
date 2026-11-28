import type { ReactNode } from 'react';
import { Card } from './Card';

interface SectionCardProps {
  icon: ReactNode;
  title: string;
  description?: string;
  children: ReactNode;
}

export function SectionCard({ icon, title, description, children }: SectionCardProps) {
  return (
    <Card className="p-6 space-y-4">
      <div>
        <div className="flex items-center gap-2 text-lg font-semibold text-fg">
          {icon}
          {title}
        </div>
        {description ? <p className="text-sm text-fg-muted mt-1">{description}</p> : null}
      </div>
      {children}
    </Card>
  );
}
