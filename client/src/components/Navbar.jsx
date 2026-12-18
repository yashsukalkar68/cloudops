import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LINKS = {
  employee: [
    { to: '/incidents', label: 'My incidents' },
    { to: '/incidents/new', label: 'Report incident' },
  ],
  engineer: [{ to: '/workspace', label: 'My workspace' }],
  admin: [{ to: '/admin', label: 'Manage' }, { to: '/incidents', label: 'All incidents' }],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">CloudOps</NavLink>
        {user && (
          <>
            <nav className="nav-links" aria-label="Main">
              {LINKS[user.role].map((link) => (
                <NavLink key={link.to} to={link.to} end className="nav-link">{link.label}</NavLink>
              ))}
            </nav>
            <div className="nav-user">
              <span className="nav-name">{user.name} <small>{user.role}</small></span>
              <button className="btn btn-ghost" onClick={handleLogout}>Log out</button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
