import { useEffect, useState } from 'react';
import { api } from '../api/client';

// Users for the assignee dropdown. Only admins may call GET /api/users,
// so nothing is requested for engineers.
export default function useUsers(enabled) {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    if (!enabled) return;
    api('/users')
      .then((res) => setUsers(res.data))
      .catch(() => setUsers([]));
  }, [enabled]);

  return users;
}
