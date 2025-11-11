import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated } = useAuth();
  const email = user?.email || null;
  const role = user?.role || null;
  // no mobile hamburger menu needed — simplified header

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="site-nav">
      <div className="nav-inner app-container">
        <div className="top-bar">
          {/* Left side - Logo / Brand */}
          <div className="nav-left">
            <Link to="/" className="brand" aria-label="Campus Issue Management System">
              {/* Brand text - large and prominent */}
              <span className="brand-title">Campus Issue Management System</span>
            </Link>
          </div>

          {/* Right side - Logout + hamburger */}
          <div className="nav-right">
            {isAuthenticated ? (
              <button onClick={handleLogout} className="btn-ghost">Logout</button>
            ) : (
              <Link to="/login" className="btn-ghost">Login</Link>
            )}
            {/* hamburger removed per design — no three-line box near logout */}
          </div>
        </div>

        {/* Navigation row - links beneath the brand */}
        <div className="nav-row">
          <nav className="nav-links" aria-label="Main Navigation">
            <Link to="/" className="nav-item">Home</Link>
            {/* Hide Raise Complaint from staff users */}
            {role !== 'staff' && <Link to="/raise" className="nav-item">Raise Complaint</Link>}
            <Link to="/complaints" className="nav-item">All Complaints</Link>
            <Link to="/feedback" className="nav-item">Feedback</Link>
            <Link to="/support" className="nav-item">Support</Link>
            {/* Progress updates: available to authenticated users so students can view progress entries */}
            {isAuthenticated && <Link to="/progress" className="nav-item">Progress</Link>}
            <Link to="/profile" className="nav-item">Profile</Link>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
