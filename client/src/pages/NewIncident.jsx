import { useNavigate } from 'react-router';
import { api } from '../api/client';
import IncidentForm from '../components/IncidentForm';
import { useAuth } from '../context/AuthContext';
import useUsers from '../hooks/useUsers';

export default function NewIncident() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const users = useUsers(isAdmin); // only admins may assign while creating

  async function handleCreate(payload) {
    const res = await api('/incidents', { method: 'POST', body: payload });
    navigate(`/incidents/${res.data._id}`);
  }

  return (
    <>
      <h1>New incident</h1>
      <div className="card">
        <IncidentForm
          users={isAdmin ? users : undefined}
          submitLabel="Create incident"
          onSubmit={handleCreate}
          onCancel={() => navigate('/incidents')}
        />
      </div>
    </>
  );
}
