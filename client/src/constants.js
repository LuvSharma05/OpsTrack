// Labels and options shared by the pages. The server enforces every rule;
// the client uses these only to show the right choices.

export const STATUS_LABELS = {
  open: 'Open',
  investigating: 'Investigating',
  resolved: 'Resolved',
};

export const SEVERITY_LABELS = {
  1: 'Low',
  2: 'Medium',
  3: 'High',
  4: 'Critical',
};

// Mirrors the server's status flow, to decide which buttons to show
export const NEXT_STATUS_ACTIONS = {
  open: [{ to: 'investigating', label: 'Start investigating' }],
  investigating: [{ to: 'resolved', label: 'Mark resolved' }],
  resolved: [{ to: 'open', label: 'Reopen' }],
};

export function formatDateTime(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
