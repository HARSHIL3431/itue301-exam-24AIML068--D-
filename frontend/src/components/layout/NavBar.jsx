import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../common/Button';

export default function NavBar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <span>
            Swift<span className="brand-accent">Parcel</span>
          </span>
        </Link>

        <nav className="navbar-links" aria-label="Primary navigation">
          <NavLink to="/track" className="nav-link">
            Track Parcel
          </NavLink>

          {!isAuthenticated && (
            <>
              <NavLink to="/login" className="nav-link">
                Login
              </NavLink>
              <NavLink to="/register" className="nav-link">
                Register
              </NavLink>
            </>
          )}

          {isAuthenticated && user?.role === 'customer' && (
            <>
              <NavLink to="/dashboard" className="nav-link">
                Dashboard
              </NavLink>
              <NavLink to="/book" className="nav-link">
                Book Parcel
              </NavLink>
              <NavLink to="/my-parcels" className="nav-link">
                My Parcels
              </NavLink>
            </>
          )}

          {isAuthenticated && user?.role === 'agent' && (
            <NavLink to="/agent" className="nav-link">
              Agent Panel
            </NavLink>
          )}

          {isAuthenticated && (
            <>
              <span className="nav-user-pill">
                {user?.name} ({user?.role})
              </span>
              <Button variant="accent" size="sm" onClick={handleLogout}>
                Logout
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
