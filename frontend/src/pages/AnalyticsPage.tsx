import { useEffect, useState } from 'react';
import { apiService } from '../services/api';
import type { ResourceAnalytics, UsageStats, PeakHours } from '../types';
import './AnalyticsPage.css';

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<ResourceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const data = await apiService.getDashboardAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading analytics...</div>;
  }

  if (!analytics) {
    return <div>No analytics data available</div>;
  }

  return (
    <div className="analytics-page">
      <h1>Analytics Dashboard</h1>
      <p className="page-subtitle">Resource usage insights and optimization data</p>

      <div className="analytics-grid">
        <div className="analytics-card">
          <h2>Most Used Resources</h2>
          <div className="stats-list">
            {analytics.mostUsed.map((stat, index) => (
              <div key={stat.resourceId} className="stat-item">
                <div className="stat-rank">#{index + 1}</div>
                <div className="stat-details">
                  <div className="stat-name">{stat.resourceName}</div>
                  <div className="stat-metrics">
                    <span>{stat.totalBookings} bookings</span>
                    <span>{stat.totalHours.toFixed(1)} hours</span>
                    <span>{stat.utilizationRate.toFixed(1)}% utilization</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="analytics-card">
          <h2>Underutilized Resources</h2>
          <div className="stats-list">
            {analytics.leastUsed.slice(0, 5).map((stat, index) => (
              <div key={stat.resourceId} className="stat-item">
                <div className="stat-rank">#{index + 1}</div>
                <div className="stat-details">
                  <div className="stat-name">{stat.resourceName}</div>
                  <div className="stat-metrics">
                    <span>{stat.totalBookings} bookings</span>
                    <span>{stat.utilizationRate.toFixed(1)}% utilization</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="analytics-card">
          <h2>Peak Usage Hours</h2>
          <div className="peak-hours-chart">
            {analytics.peakHours.slice(0, 12).map((peak) => (
              <div key={peak.hour} className="peak-hour-item">
                <div className="peak-hour-label">
                  {peak.hour}:00 - {peak.hour + 1}:00
                </div>
                <div className="peak-hour-bar-container">
                  <div
                    className="peak-hour-bar"
                    style={{
                      width: `${(peak.bookingCount / Math.max(...analytics.peakHours.map(p => p.bookingCount))) * 100}%`,
                    }}
                  >
                    {peak.bookingCount} bookings
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="analytics-card">
          <h2>Category Breakdown</h2>
          <div className="category-stats">
            {analytics.categoryBreakdown.map((category) => (
              <div key={category.category} className="category-item">
                <div className="category-header">
                  <strong>{category.category.replace('_', ' ')}</strong>
                </div>
                <div className="category-metrics">
                  <span>{category.totalBookings} total bookings</span>
                  <span>{category.totalResources} resources</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
