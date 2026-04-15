import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import './Layout.css';

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="layout">
      <header className="header">
        <div className="container">
          <div className="header-content">
            <NavLink to="/dashboard" className="logo">
              <div className="logo-mark">SC</div>
              <div className="logo-text">
                <span className="logo-title">Smart Campus</span>
                <span className="logo-subtitle">Resource Optimization Suite</span>
              </div>
            </NavLink>
            <nav className="nav">
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  `nav-link${isActive ? ' nav-link-active' : ''}`
                }
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/resources"
                className={({ isActive }) =>
                  `nav-link${isActive ? ' nav-link-active' : ''}`
                }
              >
                Resources
              </NavLink>
              <NavLink
                to="/bookings"
                className={({ isActive }) =>
                  `nav-link${isActive ? ' nav-link-active' : ''}`
                }
              >
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink
                  to="/analytics"
                  className={({ isActive }) =>
                    `nav-link${isActive ? ' nav-link-active' : ''}`
                  }
                >
                  Analytics
                </NavLink>
              )}
            </nav>
            <div className="user-menu">
              {user && (
                <>
                  <div className="user-meta" onClick={() => setMenuOpen((o) => !o)}>
                    <div className="user-info">
                      <span className="user-name">
                        {user.firstName} {user.lastName}
                      </span>
                      <span className="user-role">{user.role}</span>
                    </div>
                    <div className="user-avatar">
                      {`${user.firstName[0]}${user.lastName[0]}`.toUpperCase()}
                    </div>
                  </div>
                  {menuOpen && (
                    <div className="user-dropdown">
                      <button
                        type="button"
                        className="user-dropdown-item"
                        onClick={() => {
                          setMenuOpen(false);
                          navigate('/overview');
                        }}
                      >
                        Overview
                      </button>
                      <button
                        type="button"
                        className="user-dropdown-item"
                        onClick={handleLogout}
                      >
                        Logout
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </header>
      <main className="main-content">
        <div className="container">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
