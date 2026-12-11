import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout, isAdmin, isCrew } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const scrollToSection = (e, sectionId) => {
    e.preventDefault();
    navigate('/crew');
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to={isCrew() ? '/crew' : '/dashboard'} className="navbar-brand">
          Maritime Compliance
        </Link>
        
        <div className="navbar-menu">
          {user && (
            <>
              {isAdmin() && (
                <>
                  <Link to="/dashboard" className="navbar-link">Dashboard</Link>
                  <Link to="/maintenance" className="navbar-link">Maintenance</Link>
                  <Link to="/drills" className="navbar-link">Drills</Link>
                  <Link to="/manage" className="navbar-link">Users &amp; Ships</Link>
                </>
              )}
              
              {isCrew() && (
                <>
                  <a
                    href="#my-tasks"
                    className="navbar-link"
                    onClick={(e) => scrollToSection(e, 'my-tasks')}
                  >
                    My Tasks
                  </a>
                  <a
                    href="#upcoming-drills"
                    className="navbar-link"
                    onClick={(e) => scrollToSection(e, 'upcoming-drills')}
                  >
                    My Drills
                  </a>
                </>
              )}
              
              <span className="navbar-user">Welcome, {user.name}</span>
              <button onClick={handleLogout} className="navbar-logout">
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;