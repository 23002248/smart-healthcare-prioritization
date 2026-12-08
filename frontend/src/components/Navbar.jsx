import { NavLink, useNavigate } from 'react-router-dom';
import { clearAuth, getAuth, getDefaultRouteForRole } from '../utils/auth';

const NAV_ITEMS_BY_ROLE = {
  NURSE: [
    { to: '/nurse/register', label: 'Patient Registration' },
    { to: '/nurse/assessment', label: 'Pre-Consultation Assessment' },
    { to: '/history', label: 'Patient & Risk History' },
  ],
  DOCTOR: [
    { to: '/doctor/queue', label: 'Waiting Queue' },
    { to: '/history', label: 'Patient & Risk History' },
  ],
  ADMIN: [
    { to: '/admin/users', label: 'User Management' },
  ],
};

export default function Navbar() {
  const navigate = useNavigate();
  const auth = getAuth();

  if (!auth) {
    return null;
  }

  const navItems = NAV_ITEMS_BY_ROLE[auth.role] || [];

  function handleLogout() {
    clearAuth();
    navigate('/login', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to={getDefaultRouteForRole(auth.role)} className="navbar-brand">
          Smart Healthcare Prioritization
        </NavLink>

        <nav className="navbar-links" aria-label="Role navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar-user">
          <span>{auth.fullName || auth.username}</span>
          <span className="role-pill">{auth.role}</span>
          <button type="button" className="btn-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
