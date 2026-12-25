import { useState } from 'react';
import { ApiError } from '../api/client';
import { SEVERITY_LABELS } from '../constants';

const EMPTY = { title: '', description: '', severity: '2', affectedService: '', assignee: '' };

// Used to create and to edit. `users` is passed only when the assignee field should
// show (admin creating an incident); editing never changes the assignee.
export default function IncidentForm({ initialValues, users, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});

    const payload = {
      title: values.title,
      description: values.description,
      severity: Number(values.severity),
      affectedService: values.affectedService,
    };
    if (users && values.assignee) payload.assignee = values.assignee;

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.message);
      if (err instanceof ApiError) setFieldErrors(err.fieldErrors());
      setSubmitting(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {error && <p className="error">{error}</p>}

      <label>
        Title
        <input value={values.title} onChange={update('title')} required minLength={3} maxLength={200} />
        {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}
      </label>

      <label>
        Description
        <textarea value={values.description} onChange={update('description')} rows={5} required maxLength={5000} />
        {fieldErrors.description && <span className="field-error">{fieldErrors.description}</span>}
      </label>

      <div className="form-row">
        <label>
          Severity
          <select value={values.severity} onChange={update('severity')}>
            {Object.entries(SEVERITY_LABELS)
              .reverse()
              .map(([value, label]) => (
                <option key={value} value={value}>
                  {value} · {label}
                </option>
              ))}
          </select>
          {fieldErrors.severity && <span className="field-error">{fieldErrors.severity}</span>}
        </label>

        <label>
          Affected service
          <input value={values.affectedService} onChange={update('affectedService')} required maxLength={100} />
          {fieldErrors.affectedService && <span className="field-error">{fieldErrors.affectedService}</span>}
        </label>
      </div>

      {users && (
        <label>
          Assignee
          <select value={values.assignee} onChange={update('assignee')}>
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u._id} value={u._id}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>
          {fieldErrors.assignee && <span className="field-error">{fieldErrors.assignee}</span>}
        </label>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
