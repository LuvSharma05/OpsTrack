import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="navbar">
        <span className="brand">OpsTrack</span>
        <nav>
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/incidents">Incidents</NavLink>
        </nav>
        <div className="navbar-user">
          <span>
            {user.name} <span className="role-tag">{user.role}</span>
          </span>
          <button type="button" className="btn btn-ghost" onClick={() => logout({ byUser: true })}>
            Log out
          </button>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
