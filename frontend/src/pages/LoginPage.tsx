import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './AuthPage.css';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="auth-hero-content">
          <h1 className="auth-hero-title">Smart Campus Platform</h1>
          <p className="auth-hero-subtitle">
            Intelligent resource optimization for classrooms, labs, seminar halls and equipment
            – designed for real campus workloads, not just CRUD.
          </p>
          <ul className="auth-hero-highlights">
            <li>
              <span className="auth-hero-dot" />
              Interval-based conflict detection to prevent double-bookings
            </li>
            <li>
              <span className="auth-hero-dot" />
              Priority engine that favours exams, faculty sessions, and critical events
            </li>
            <li>
              <span className="auth-hero-dot" />
              Live analytics on peak hours and underutilized resources
            </li>
          </ul>
        </div>
      </section>

      <section className="auth-card-wrapper">
        <div className="auth-card">
          <h2>Welcome back</h2>
          <p className="auth-card-subtitle">
            Sign in to manage bookings and track your campus resources.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                minLength={6}
                required
              />
            </div>
            {error && <div className="error">{error}</div>}

            <div className="auth-actions-row">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Logging in...' : 'Login'}
              </button>
              <p className="auth-link">
                New here? <Link to="/register">Create an account</Link>
              </p>
            </div>
          </form>

          <p className="auth-meta">
            Demo tip: <span>Start as a student/faculty, then promote one user to ADMIN for full control.</span>
          </p>
        </div>
      </section>
    </div>
  );
}
