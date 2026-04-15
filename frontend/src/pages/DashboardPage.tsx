import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import type { Booking, Resource } from '../types';
import { format } from 'date-fns';
import './DashboardPage.css';

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [availableResources, setAvailableResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [bookingsData, resourcesData] = await Promise.all([
        apiService.getMyBookings(1, 5),
        apiService.getResources(1, 6, undefined, true),
      ]);
      setRecentBookings(bookingsData.data);
      setAvailableResources(resourcesData.data);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading dashboard...</div>;
  }

  return (
    <div className="dashboard">
      <h1>Welcome, {user?.firstName}!</h1>
      <p className="dashboard-subtitle">Smart Campus Resource Booking Platform</p>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <h2>My Recent Bookings</h2>
          {recentBookings.length === 0 ? (
            <p>No bookings yet. <Link to="/bookings">Create a booking</Link></p>
          ) : (
            <div className="bookings-list">
              {recentBookings.map((booking) => (
                <div key={booking.id} className="booking-item">
                  <div className="booking-header">
                    <strong>{booking.resource?.name}</strong>
                    <span className={`status status-${booking.status.toLowerCase()}`}>
                      {booking.status}
                    </span>
                  </div>
                  <div className="booking-details">
                    <p>{booking.purpose}</p>
                    <p className="booking-time">
                      {format(new Date(booking.startTime), 'MMM dd, yyyy HH:mm')} -{' '}
                      {format(new Date(booking.endTime), 'HH:mm')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Link to="/bookings" className="btn btn-primary">
            View All Bookings
          </Link>
        </div>

        <div className="dashboard-card">
          <h2>Available Resources</h2>
          {availableResources.length === 0 ? (
            <p>No resources available</p>
          ) : (
            <div className="resources-list">
              {availableResources.map((resource) => (
                <div key={resource.id} className="resource-item">
                  <div className="resource-header">
                    <strong>{resource.name}</strong>
                    <span className="resource-category">{resource.category}</span>
                  </div>
                  {resource.location && (
                    <p className="resource-location">📍 {resource.location}</p>
                  )}
                  {resource.capacity && (
                    <p className="resource-capacity">Capacity: {resource.capacity}</p>
                  )}
                </div>
              ))}
            </div>
          )}
          <Link to="/resources" className="btn btn-primary">
            Browse All Resources
          </Link>
        </div>
      </div>

      {isAdmin && (
        <div className="dashboard-card admin-section">
          <h2>Admin Quick Actions</h2>
          <div className="admin-actions">
            <Link to="/analytics" className="btn btn-primary">
              View Analytics
            </Link>
            <Link to="/bookings?status=PENDING" className="btn btn-secondary">
              Review Pending Bookings
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
