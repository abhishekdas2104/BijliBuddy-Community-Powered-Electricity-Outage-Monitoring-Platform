const STATUS_STYLES = {
  Reported: {
    pill: 'bg-red-soft text-restrained-red border-restrained-red/25',
    dot: 'bg-restrained-red'
  },
  'Community Confirmed': {
    pill: 'bg-brand-blue-tint text-brand-blue border-brand-blue/25',
    dot: 'bg-brand-blue'
  },
  'Under Investigation': {
    pill: 'bg-amber-soft text-muted-amber border-muted-amber/30',
    dot: 'bg-muted-amber'
  },
  'Work in Progress': {
    pill: 'bg-amber-soft text-muted-amber border-muted-amber/35',
    dot: 'bg-muted-amber'
  },
  Resolved: {
    pill: 'bg-success-soft text-forest-success border-forest-success/25',
    dot: 'bg-forest-success'
  }
};

const PRIORITY_STYLES = {
  Critical: 'bg-red-soft text-restrained-red border-restrained-red/25',
  High: 'bg-amber-soft text-muted-amber border-muted-amber/30',
  Medium: 'bg-brand-blue-tint text-brand-blue border-brand-blue/25',
  Low: 'bg-surface-stone text-ink-secondary border-enterprise-border'
};

export function StatusBadge({ status }) {
  const config = STATUS_STYLES[status] || {
    pill: 'bg-surface-stone text-ink-secondary border-enterprise-border',
    dot: 'bg-ink-secondary'
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border font-mono text-[11px] font-medium whitespace-nowrap transition-colors duration-150 ${config.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      <span>{status}</span>
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const style =
    PRIORITY_STYLES[priority] || 'bg-surface-stone text-ink-secondary border-enterprise-border';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border font-mono text-[11px] font-medium whitespace-nowrap ${style}`}
    >
      {priority}
    </span>
  );
}
