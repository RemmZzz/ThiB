import type { ReactNode } from 'react';
import { Card } from './Primitives';

export function StatisticsCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <Card className="metric">
      {icon && (
        <span className="metric-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <b className="tabular-nums">{value}</b>
      <span className="muted small">{label}</span>
    </Card>
  );
}
