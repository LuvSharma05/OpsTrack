import { useEffect, useState } from 'react';
import { SEVERITY_LABELS, STATUS_LABELS } from '../constants';

// Controlled by the Incidents page. The search box waits 300 ms after typing stops,
// so the API is not called on every key press.
export default function Filters({ values, onChange }) {
  const [search, setSearch] = useState(values.search || '');

  // Keep the box in sync when the URL changes (e.g. browser back button)
  useEffect(() => setSearch(values.search || ''), [values.search]);

  useEffect(() => {
    if (search === (values.search || '')) return undefined;
    const timer = setTimeout(() => onChange({ search }), 300);
    return () => clearTimeout(timer);
  }, [search, values.search, onChange]);

  return (
    <div className="filters">
      <input
        type="search"
        placeholder="Search title, description, service…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Search incidents"
      />
      <select value={values.status || ''} onChange={(e) => onChange({ status: e.target.value })} aria-label="Status">
        <option value="">All statuses</option>
        {Object.entries(STATUS_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <select value={values.severity || ''} onChange={(e) => onChange({ severity: e.target.value })} aria-label="Severity">
        <option value="">All severities</option>
        {Object.entries(SEVERITY_LABELS)
          .reverse()
          .map(([value, label]) => (
            <option key={value} value={value}>
              {value} · {label}
            </option>
          ))}
      </select>
      <select value={values.assignee || ''} onChange={(e) => onChange({ assignee: e.target.value })} aria-label="Assignee">
        <option value="">Anyone</option>
        <option value="me">Assigned to me</option>
        <option value="unassigned">Unassigned</option>
      </select>
    </div>
  );
}
