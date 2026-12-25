import { STATUS_LABELS, formatDateTime } from '../constants';

function describe(entry) {
  switch (entry.type) {
    case 'created':
      return 'created the incident';
    case 'status':
      return (
        <>
          changed status from <strong>{STATUS_LABELS[entry.fromStatus]}</strong> to{' '}
          <strong>{STATUS_LABELS[entry.toStatus]}</strong>
        </>
      );
    case 'assignee':
      if (!entry.toAssignee) {
        return (
          <>
            unassigned <strong>{entry.fromAssignee?.name ?? 'a deleted user'}</strong>
          </>
        );
      }
      return (
        <>
          assigned the incident to <strong>{entry.toAssignee.name}</strong>
          {entry.fromAssignee && <> (was {entry.fromAssignee.name})</>}
        </>
      );
    default:
      return entry.type;
  }
}

// Newest first, so the latest change is at the top
export default function Timeline({ entries }) {
  return (
    <ol className="timeline">
      {[...entries].reverse().map((entry, index) => (
        <li key={`${entry.at}-${index}`}>
          <div>
            <strong>{entry.by?.name ?? 'A deleted user'}</strong> {describe(entry)}
          </div>
          <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
        </li>
      ))}
    </ol>
  );
}
