import { Link } from 'react-router';

export default function NotFound() {
  return (
    <div className="page-message">
      <h1>Page not found</h1>
      <Link to="/incidents">Go to incidents</Link>
    </div>
  );
}
