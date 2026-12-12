import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Login.css';

const DEMO_ADMIN_EMAIL = process.env.REACT_APP_DEMO_ADMIN_EMAIL || '';
const DEMO_ADMIN_PASSWORD = process.env.REACT_APP_DEMO_ADMIN_PASSWORD || '';
const DEMO_CREW_EMAIL = process.env.REACT_APP_DEMO_CREW_EMAIL || '';
const DEMO_CREW_PASSWORD = process.env.REACT_APP_DEMO_CREW_PASSWORD || '';

const hasDemoConfig = Boolean(
  (DEMO_ADMIN_EMAIL && DEMO_ADMIN_PASSWORD) ||
  (DEMO_CREW_EMAIL && DEMO_CREW_PASSWORD)
);

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showDemoOptions, setShowDemoOptions] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password);

    if (result.success) {
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      if (storedUser.role === 'CREW') {
        navigate('/crew');
      } else {
        navigate('/dashboard');
      }
    } else {
      setError(result.error || 'Invalid email or password');
    }

    setLoading(false);
  };

  const fillDemoCredentials = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="login-container">
      <div className="login-wrapper">
        <div className="login-brand-panel">
          <span className="brand-badge">MARITIME OPERATIONS PORTAL</span>
          <h1>Maritime Safety &amp; Compliance System</h1>
          <p className="brand-subtitle">
            Centralized fleet platform for tracking vessel preventive maintenance,
            mandatory SOLAS safety drills, and real-time crew compliance audits.
          </p>
          <ul className="feature-highlights">
            <li>Role-Based Access Control (Admin &amp; Vessel Crew)</li>
            <li>Real-Time Compliance Analytics &amp; Overdue Alerts</li>
            <li>End-to-End Maintenance &amp; Safety Drill Audit Logs</li>
          </ul>
        </div>

        <div className="login-card">
          <h2>Sign In</h2>
          <p className="login-hint">Enter your fleet credentials to access your workspace</p>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="email">Official Email</label>
              <input
                type="email"
                id="email"
                name="email"
                autoComplete="email"
                placeholder="name@maritime.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <button type="submit" disabled={loading} className="login-button">
              {loading ? 'Authenticating...' : 'Sign In to Portal'}
            </button>
          </form>

          {hasDemoConfig && (
            <div className="demo-accounts">
              <button
                type="button"
                className="demo-btn"
                onClick={() => setShowDemoOptions((prev) => !prev)}
                style={{ width: '100%', marginBottom: showDemoOptions ? '10px' : '0' }}
              >
                {showDemoOptions ? 'Hide Demo Sandbox Access' : 'Demo Sandbox Access'}
              </button>

              {showDemoOptions && (
                <div className="demo-buttons">
                  {DEMO_ADMIN_EMAIL && DEMO_ADMIN_PASSWORD && (
                    <button
                      type="button"
                      className="demo-btn"
                      onClick={() => fillDemoCredentials(DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD)}
                    >
                      Admin Sandbox
                    </button>
                  )}
                  {DEMO_CREW_EMAIL && DEMO_CREW_PASSWORD && (
                    <button
                      type="button"
                      className="demo-btn"
                      onClick={() => fillDemoCredentials(DEMO_CREW_EMAIL, DEMO_CREW_PASSWORD)}
                    >
                      Crew Sandbox
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;