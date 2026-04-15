import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import type { Booking, Resource } from '../types';
import { format } from 'date-fns';
import './OverviewPage.css';

export default function OverviewPage() {
  const { user, isAdmin, isFaculty, isStudent } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [bookingsRes, resourcesRes] = await Promise.all([
          apiService.getMyBookings(1, 10),
          apiService.getResources(1, 20, undefined, true),
        ]);
        setBookings(bookingsRes.data);
        setResources(resourcesRes.data);
      } catch (error) {
        console.error('Failed to load overview data:', error);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const upcoming = bookings
    .filter((b) => new Date(b.startTime) >= new Date())
    .slice(0, 3);

  const recent = bookings.slice(0, 3);

  const roleLabel = isAdmin ? 'Administrator' : isFaculty ? 'Faculty Member' : isStudent ? 'Student' : 'User';

  return (
    <div className="overview-page">
      <section className="overview-hero">
        <div className="overview-hero-main">
          <p className="overview-badge">Profile Overview</p>
          <h1>
            {user?.firstName} {user?.lastName}
          </h1>
          <p className="overview-subtitle">
            {roleLabel}
            {user?.department ? ` • ${user.department}` : ''}
          </p>
        </div>
        <div className="overview-kpis">
          <div className="overview-kpi-card">
            <span className="overview-kpi-label">Total bookings</span>
            <span className="overview-kpi-value">{bookings.length}</span>
          </div>
          <div className="overview-kpi-card">
            <span className="overview-kpi-label">Upcoming</span>
            <span className="overview-kpi-value">{upcoming.length}</span>
          </div>
          <div className="overview-kpi-card">
            <span className="overview-kpi-label">Active resources</span>
            <span className="overview-kpi-value">{resources.length}</span>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="overview-loading">Loading your overview...</div>
      ) : (
        <section className="overview-grid">
          <div className="overview-card overview-card-large">
            <h2>Upcoming bookings</h2>
            {upcoming.length === 0 ? (
              <p className="overview-empty">
                You have no upcoming bookings. Use the <strong>My Bookings</strong> page to
                request time slots on labs, classrooms or equipment.
              </p>
            ) : (
              <ul className="overview-list">
                {upcoming.map((b) => (
                  <li key={b.id} className="overview-list-item">
                    <div>
                      <div className="overview-list-title">{b.resource?.name ?? 'Resource'}</div>
                      <div className="overview-list-sub">
                        {b.purpose} •{' '}
                        {format(new Date(b.startTime), 'MMM dd, HH:mm')} –{' '}
                        {format(new Date(b.endTime), 'HH:mm')}
                      </div>
                    </div>
                    <span className={`status status-${b.status.toLowerCase()}`}>{b.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="overview-card">
            <h2>Recently used resources</h2>
            {resources.length === 0 ? (
              <p className="overview-empty">
                No active resources yet. Once the admin configures classrooms, labs and halls,
                they will appear here with quick access.
              </p>
            ) : (
              <ul className="overview-resource-list">
                {resources.slice(0, 5).map((r) => (
                  <li key={r.id}>
                    <div className="overview-resource-name">{r.name}</div>
                    <div className="overview-resource-meta">
                      {r.category}
                      {r.location ? ` • ${r.location}` : ''}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="overview-card">
            <h2>Recent booking history</h2>
            {recent.length === 0 ? (
              <p className="overview-empty">
                No booking history yet. Start with a test booking to see how the conflict
                detection and priority algorithms react.
              </p>
            ) : (
              <ul className="overview-history-list">
                {recent.map((b) => (
                  <li key={b.id}>
                    <div className="overview-history-main">
                      <span className="overview-history-resource">
                        {b.resource?.name ?? 'Resource'}
                      </span>
                      <span className="overview-history-time">
                        {format(new Date(b.startTime), 'dd MMM, HH:mm')}
                      </span>
                    </div>
                    <div className="overview-history-meta">
                      <span>{b.purpose}</span>
                      {b.priorityScore !== undefined && b.priorityScore !== null && (
                        <span>Priority {b.priorityScore.toFixed(1)}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

