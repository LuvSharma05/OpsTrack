import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client';
import { SEVERITY_LABELS } from '../constants';

// 95 minutes -> "1h 35m"; 26 hours -> "1d 2h"
function formatDuration(ms) {
  const minutes = Math.round(ms / 60000);
  if (minutes < 1) return 'under 1m';
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function StatTile({ label, value, note, to }) {
  const content = (
    <>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {note && <span className="stat-note">{note}</span>}
    </>
  );
  return to ? (
    <Link to={to} className="card stat-tile stat-link">
      {content}
    </Link>
  ) : (
    <div className="card stat-tile">{content}</div>
  );
}

// One series, so one colour and no legend. Built as a table: screen readers get the
// numbers, and each bar's width is its share of the largest count.
function SeverityBars({ counts, total }) {
  const max = Math.max(...Object.values(counts), 1);
  const rows = [4, 3, 2, 1]; // most severe first

  return (
    <table className="bar-table">
      <caption className="visually-hidden">Open incidents by severity</caption>
      <thead className="visually-hidden">
        <tr>
          <th scope="col">Severity</th>
          <th scope="col">Open incidents</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((severity) => {
          const count = counts[severity];
          const share = total ? Math.round((count / total) * 100) : 0;
          return (
            <tr key={severity} tabIndex={0} className="bar-row">
              <th scope="row">
                {severity} · {SEVERITY_LABELS[severity]}
              </th>
              <td>
                <div className="bar-track">
                  {/* Lengths are exact shares of the room left after the 3rem value label */}
                  {count > 0 && <div className="bar" style={{ width: `calc((100% - 3rem) * ${count / max})` }} />}
                  <span className="bar-value">{count}</span>
                </div>
                <span className="bar-tooltip" role="tooltip">
                  {SEVERITY_LABELS[severity]}: {count} open ({share}% of open incidents)
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    api('/dashboard')
      .then((res) => !stale && setData(res.data))
      .catch((err) => !stale && setError(err.message));
    return () => {
      stale = true;
    };
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="page-message">Loading…</p>;

  return (
    <>
      <h1>Dashboard</h1>

      <div className="stat-row">
        <StatTile
          label="Open incidents"
          value={data.totalOpen}
          note={`${data.byStatus.open} open · ${data.byStatus.investigating} investigating`}
        />
        <StatTile
          label="Critical open"
          value={data.openBySeverity[4]}
          note="Severity 4"
          to="/incidents?severity=4"
        />
        <StatTile label="Resolved" value={data.byStatus.resolved} to="/incidents?status=resolved" />
        <StatTile
          label="Average resolution time"
          value={data.averageResolutionMs === null ? '—' : formatDuration(data.averageResolutionMs)}
          note={
            data.resolvedCount
              ? `From creation to resolution, over ${data.resolvedCount} resolved incident${data.resolvedCount === 1 ? '' : 's'}`
              : 'No resolved incidents yet'
          }
        />
      </div>

      <section className="card">
        <h2>Open incidents by severity</h2>
        <p className="muted small chart-note">Open and investigating incidents</p>
        {data.totalOpen === 0 ? (
          <p className="page-message">No open incidents.</p>
        ) : (
          <SeverityBars counts={data.openBySeverity} total={data.totalOpen} />
        )}
      </section>
    </>
  );
}
