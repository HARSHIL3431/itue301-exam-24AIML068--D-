import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function DashboardLayout({ children }) {
  const { user } = useAuth();

  return (
    <div className="dashboard-shell">
      <aside className="sidebar" aria-label="Dashboard navigation">
        {user?.role === 'customer' ? (
          <>
            <NavLink to="/dashboard" className="sidebar-link">
              Overview
            </NavLink>
            <NavLink to="/book" className="sidebar-link">
              Book Parcel
            </NavLink>
            <NavLink to="/my-parcels" className="sidebar-link">
              My Parcels
            </NavLink>
            <NavLink to="/track" className="sidebar-link">
              Track Parcel
            </NavLink>
          </>
        ) : (
          <>
            <NavLink to="/agent" className="sidebar-link">
              Agent Panel
            </NavLink>
            <NavLink to="/track" className="sidebar-link">
              Track Parcel
            </NavLink>
          </>
        )}
      </aside>
      <section>{children}</section>
    </div>
  );
}
