import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client';
import { SeverityBadge, StatusBadge } from '../components/Badges';
import IncidentForm from '../components/IncidentForm';
import Timeline from '../components/Timeline';
import { NEXT_STATUS_ACTIONS, formatDateTime } from '../constants';
import { useAuth } from '../context/AuthContext';
import useUsers from '../hooks/useUsers';

export default function IncidentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const users = useUsers(isAdmin);

  const [incident, setIncident] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let stale = false;
    setIncident(null);
    setLoadError('');
    api(`/incidents/${id}`)
      .then((res) => !stale && setIncident(res.data))
      .catch((err) => !stale && setLoadError(err.message));
    return () => {
      stale = true;
    };
  }, [id]);

  // Runs a change, then shows the incident the server sends back
  async function runAction(request) {
    setBusy(true);
    setActionError('');
    try {
      const res = await request();
      if (res?.data) setIncident(res.data);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const changeStatus = (status) =>
    runAction(() => api(`/incidents/${id}/status`, { method: 'PATCH', body: { status } }));

  const changeAssignee = (assignee) =>
    runAction(() => api(`/incidents/${id}/assign`, { method: 'PATCH', body: { assignee: assignee || null } }));

  async function handleEdit(payload) {
    // The edit route accepts only these fields; the assignee is never part of it
    const res = await api(`/incidents/${id}`, { method: 'PATCH', body: payload });
    setIncident(res.data);
    setEditing(false);
  }

  async function handleDelete() {
    if (!window.confirm('Delete this incident? This cannot be undone.')) return;
    await runAction(async () => {
      await api(`/incidents/${id}`, { method: 'DELETE' });
      navigate('/incidents', { replace: true });
    });
  }

  if (loadError) {
    return (
      <>
        <p className="error">{loadError}</p>
        <Link to="/incidents">Back to incidents</Link>
      </>
    );
  }
  if (!incident) return <p className="page-message">Loading…</p>;

  // The server decides; this only hides buttons that would be refused
  const isAssignee = incident.assignee?._id === user._id;
  const canChangeStatus = isAdmin || isAssignee;

  return (
    <>
      <Link to="/incidents" className="back-link">
        ← All incidents
      </Link>

      <div className="page-header">
        <h1>{incident.title}</h1>
        {isAdmin && !editing && (
          <div className="button-row">
            <button type="button" className="btn" onClick={() => setEditing(true)} disabled={busy}>
              Edit
            </button>
            <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={busy}>
              Delete
            </button>
          </div>
        )}
      </div>

      {actionError && <p className="error">{actionError}</p>}

      <div className="detail-grid">
        <section className="card">
          {editing ? (
            <IncidentForm
              initialValues={{
                title: incident.title,
                description: incident.description,
                severity: String(incident.severity),
                affectedService: incident.affectedService,
              }}
              submitLabel="Save changes"
              onSubmit={handleEdit}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <>
              <h2>Description</h2>
              <p className="description">{incident.description}</p>
            </>
          )}
        </section>

        <aside className="card">
          <dl className="facts">
            <dt>Status</dt>
            <dd>
              <StatusBadge status={incident.status} />
            </dd>
            <dt>Severity</dt>
            <dd>
              <SeverityBadge severity={incident.severity} />
            </dd>
            <dt>Service</dt>
            <dd>{incident.affectedService}</dd>
            <dt>Assignee</dt>
            <dd>
              {isAdmin ? (
                <select
                  value={incident.assignee?._id ?? ''}
                  onChange={(e) => changeAssignee(e.target.value)}
                  disabled={busy}
                  aria-label="Assignee"
                >
                  <option value="">Unassigned</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              ) : (
                (incident.assignee?.name ?? <span className="muted">Unassigned</span>)
              )}
            </dd>
            <dt>Reported by</dt>
            <dd>{incident.createdBy?.name}</dd>
            <dt>Created</dt>
            <dd>{formatDateTime(incident.createdAt)}</dd>
            {incident.resolvedAt && (
              <>
                <dt>Resolved</dt>
                <dd>{formatDateTime(incident.resolvedAt)}</dd>
              </>
            )}
          </dl>

          {canChangeStatus ? (
            <div className="button-row">
              {NEXT_STATUS_ACTIONS[incident.status].map((action) => (
                <button
                  key={action.to}
                  type="button"
                  className="btn btn-primary"
                  onClick={() => changeStatus(action.to)}
                  disabled={busy}
                >
                  {action.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="muted small">Only an admin or the assigned engineer can change the status.</p>
          )}
        </aside>
      </div>

      <section className="card">
        <h2>Timeline</h2>
        <Timeline entries={incident.timeline} />
      </section>
    </>
  );
}
