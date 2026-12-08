import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginUser, USE_MOCK } from '../services/api';
import { getDefaultRouteForRole, saveAuth } from '../utils/auth';

export default function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const authData = await loginUser(username, password);
      saveAuth(authData);
      navigate(getDefaultRouteForRole(authData.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemoAccount(demoUsername, demoPassword) {
    setUsername(demoUsername);
    setPassword(demoPassword);
    setError('');
  }

  return (
    <div className="login-shell">
      <div className="login-card">
        <h1 className="page-title">Smart Healthcare Portal</h1>
        <p className="page-subtitle" style={{ marginBottom: 18 }}>
          Secure Patient Risk Assessment &amp; Dynamic Prioritization
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              className="form-control"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 6 }}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {USE_MOCK && (
          <div className="disclaimer-box" style={{ marginTop: 18 }}>
            <strong>Demo Mode (Mock Auth Active):</strong> Quick-fill credentials:
            <div className="demo-buttons">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoAccount('nurse', 'nurse123')}
              >
                Nurse (nurse / nurse123)
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoAccount('doctor', 'doctor123')}
              >
                Doctor (doctor / doctor123)
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoAccount('admin', 'admin123')}
              >
                Admin (admin / admin123)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
