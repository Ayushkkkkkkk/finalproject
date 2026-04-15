import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './AuthPage.css';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    department: '',
    role: 'STUDENT',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const trimmedFirstName = formData.firstName.trim();
    const trimmedLastName = formData.lastName.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedDepartment = formData.department.trim();

    if (trimmedFirstName.length < 2 || trimmedLastName.length < 2) {
      setError('First name and last name must be at least 2 characters long.');
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      setLoading(false);
      return;
    }

    try {
      await register({
        ...formData,
        firstName: trimmedFirstName,
        lastName: trimmedLastName,
        email: trimmedEmail,
        department: trimmedDepartment,
      });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="auth-hero-content">
          <h1 className="auth-hero-title">Create your campus workspace</h1>
          <p className="auth-hero-subtitle">
            Register as a student or faculty member to request slots, manage labs,
            and collaborate on shared campus infrastructure.
          </p>
          <ul className="auth-hero-highlights">
            <li>
              <span className="auth-hero-dot" />
              Visual dashboard for bookings, resources, and analytics
            </li>
            <li>
              <span className="auth-hero-dot" />
              Role-aware UI – different capabilities for Students, Faculty, Admins
            </li>
            <li>
              <span className="auth-hero-dot" />
              Designed as an academic-grade optimization system, not a toy project
            </li>
          </ul>
        </div>
      </section>

      <section className="auth-card-wrapper">
        <div className="auth-card">
          <h2>Register for Smart Campus</h2>
          <p className="auth-card-subtitle">
            Use your institutional details. Admins can later upgrade roles from the backend.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>First Name</label>
              <input
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Ayush"
                minLength={2}
                required
              />
            </div>
            <div className="form-group">
              <label>Last Name</label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                placeholder="Sharma"
                minLength={2}
                required
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="you@university.edu"
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="At least 6 characters"
                minLength={6}
                required
              />
            </div>
            <div className="form-group">
              <label>Department</label>
              <input
                type="text"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                placeholder="e.g. BCA, CSIT, Engineering"
              />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              >
                <option value="STUDENT">Student</option>
                <option value="FACULTY">Faculty</option>
              </select>
            </div>
            {error && <div className="error">{error}</div>}

            <div className="auth-actions-row">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Registering...' : 'Create account'}
              </button>
              <p className="auth-link">
                Already registered? <Link to="/login">Sign in</Link>
              </p>
            </div>
          </form>

          <p className="auth-meta">
            Note: <span>Admin accounts are created separately and can promote faculty/students.</span>
          </p>
        </div>
      </section>
    </div>
  );
}
