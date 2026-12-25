import { SEVERITY_LABELS, STATUS_LABELS } from '../constants';

export function SeverityBadge({ severity }) {
  return (
    <span className={`badge severity-${severity}`}>
      {severity} · {SEVERITY_LABELS[severity]}
    </span>
  );
}

export function StatusBadge({ status }) {
  return <span className={`badge status-${status}`}>{STATUS_LABELS[status]}</span>;
}
