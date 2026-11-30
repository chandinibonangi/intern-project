import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isStudent, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <nav className="navbar navbar-expand-lg navbar-dark sq-navbar sticky-top">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold" to="/" onClick={closeMenu}>
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-3 bg-white text-primary"
            style={{ width: 34, height: 34 }}
          >
            <i className="bi bi-ticket-perforated-fill"></i>
          </span>
          <span>SmartQueue</span>
          <span className="badge bg-info text-dark fw-semibold d-none d-sm-inline-block" style={{ fontSize: '0.68rem' }}>
            Campus
          </span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className={`collapse navbar-collapse ${menuOpen ? 'show' : ''}`}>
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 gap-lg-1">
            <li className="nav-item">
              <NavLink className="nav-link" to="/" end onClick={closeMenu}>
                <i className="bi bi-house-door me-1"></i>Home
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/queue-display" onClick={closeMenu}>
                <i className="bi bi-display me-1"></i>Live Queue Board
              </NavLink>
            </li>
            {isStudent && (
              <li className="nav-item">
                <NavLink className="nav-link" to="/student/dashboard" onClick={closeMenu}>
                  <i className="bi bi-person-badge me-1"></i>Student Dashboard
                </NavLink>
              </li>
            )}
            {isAdmin && (
              <li className="nav-item">
                <NavLink className="nav-link" to="/admin/dashboard" onClick={closeMenu}>
                  <i className="bi bi-speedometer2 me-1"></i>Admin Dashboard
                </NavLink>
              </li>
            )}
          </ul>

          <div className="d-flex flex-column flex-lg-row align-items-lg-center gap-2">
            {user ? (
              <>
                <span className="text-light small d-flex align-items-center gap-2 px-2 py-1 rounded bg-white bg-opacity-10">
                  <i className={`bi ${isAdmin ? 'bi-shield-lock-fill text-warning' : 'bi-mortarboard-fill text-info'}`}></i>
                  <span className="fw-semibold">{user.name}</span>
                  <span className="badge bg-light text-dark">
                    {isAdmin ? user.adminId : user.collegeId}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn btn-outline-light btn-sm"
                  onClick={handleLogout}
                >
                  <i className="bi bi-box-arrow-right me-1"></i>Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/student/auth"
                  className="btn btn-light btn-sm fw-semibold text-primary"
                  onClick={closeMenu}
                >
                  <i className="bi bi-mortarboard me-1"></i>Student Login
                </Link>
                <Link
                  to="/admin/login"
                  className="btn btn-outline-light btn-sm"
                  onClick={closeMenu}
                >
                  <i className="bi bi-shield-lock me-1"></i>Admin Login
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
