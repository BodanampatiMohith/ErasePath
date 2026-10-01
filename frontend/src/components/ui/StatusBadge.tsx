interface StatusBadgeProps {
  children: string;
  tone?: 'success' | 'warning' | 'neutral' | 'danger' | 'violet';
}

export function StatusBadge({ children, tone = 'neutral' }: StatusBadgeProps) {
  return <span className={`status-badge badge-${tone}`}><span className="status-dot" />{children}</span>;
}