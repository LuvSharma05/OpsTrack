import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { api } from '../api/client';
import { SeverityBadge, StatusBadge } from '../components/Badges';
import Filters from '../components/Filters';
import Pagination from '../components/Pagination';
import { formatDateTime } from '../constants';

const PAGE_SIZE = 10;
const FILTER_KEYS = ['search', 'status', 'severity', 'assignee'];

export default function Incidents() {
  // Filters and page live in the URL, so refresh, back and shared links keep them
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const page = Number(searchParams.get('page')) || 1;
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) || '']));
  const queryKey = searchParams.toString();

  useEffect(() => {
    // Ignore a response that arrives after the filters changed again
    let stale = false;
    setError('');
    const query = Object.fromEntries(new URLSearchParams(queryKey));
    api('/incidents', { query: { ...query, limit: PAGE_SIZE } })
      .then((res) => !stale && setResult(res))
      .catch((err) => !stale && setError(err.message));
    return () => {
      stale = true;
    };
  }, [queryKey]);

  // Changing a filter goes back to page 1
  const handleFilterChange = useCallback(
    (changes) => {
      setSearchParams((params) => {
        const next = new URLSearchParams(params);
        Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
        next.delete('page');
        return next;
      });
    },
    [setSearchParams]
  );

  const handlePageChange = (newPage) => {
    setSearchParams((params) => {
      const next = new URLSearchParams(params);
      next.set('page', newPage);
      return next;
    });
  };

  return (
    <>
      <div className="page-header">
        <h1>Incidents</h1>
        <Link to="/incidents/new" className="btn btn-primary">
          New incident
        </Link>
      </div>

      <Filters values={filters} onChange={handleFilterChange} />

      {error && <p className="error">{error}</p>}
      {!result && !error && <p className="page-message">Loading…</p>}

      {result && result.data.length === 0 && <p className="page-message">No incidents match these filters.</p>}

      {result && result.data.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Service</th>
                <th>Assignee</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((incident) => (
                <tr key={incident._id} onClick={() => navigate(`/incidents/${incident._id}`)} className="clickable">
                  <td>
                    <Link to={`/incidents/${incident._id}`} onClick={(e) => e.stopPropagation()}>
                      {incident.title}
                    </Link>
                  </td>
                  <td>
                    <SeverityBadge severity={incident.severity} />
                  </td>
                  <td>
                    <StatusBadge status={incident.status} />
                  </td>
                  <td>{incident.affectedService}</td>
                  <td>{incident.assignee?.name ?? <span className="muted">Unassigned</span>}</td>
                  <td>{formatDateTime(incident.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {result && (
        <Pagination
          page={result.pagination.page}
          totalPages={result.pagination.totalPages}
          total={result.pagination.total}
          onPageChange={handlePageChange}
        />
      )}
      {page > 1 && result && result.data.length === 0 && (
        <button type="button" className="btn" onClick={() => handlePageChange(1)}>
          Back to page 1
        </button>
      )}
    </>
  );
}
