import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import type { Booking, Resource, BookingStatus, PriorityBreakdownSnapshot } from '../types';
import { addDays, format, isSameDay, startOfDay } from 'date-fns';
import './BookingsPage.css';

function parsePriorityBreakdown(raw: unknown): PriorityBreakdownSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const keys: (keyof PriorityBreakdownSnapshot)[] = [
    'roleWeight',
    'loyaltyBonus',
    'baseScore',
    'purposeMultiplier',
    'resourceDemand',
    'demandFactor',
    'timeFactor',
    'urgencyMultiplier',
    'finalScore',
  ];
  for (const k of keys) {
    if (typeof o[k] !== 'number' || Number.isNaN(o[k] as number)) return null;
  }
  return o as unknown as PriorityBreakdownSnapshot;
}

function PriorityBreakdownSummary({ b }: { b: PriorityBreakdownSnapshot }) {
  const rows: [string, string][] = [
    ['Role weight', b.roleWeight.toFixed(2)],
    ['Loyalty bonus', b.loyaltyBonus.toFixed(2)],
    ['Base (= role + loyalty)', b.baseScore.toFixed(2)],
    ['Purpose ×', `${b.purposeMultiplier.toFixed(2)}×`],
    ['Resource demand (0–1)', b.resourceDemand.toFixed(2)],
    ['Demand ×', `${b.demandFactor.toFixed(3)}×`],
    ['Time ×', `${b.timeFactor.toFixed(2)}×`],
    ['Urgency ×', `${b.urgencyMultiplier.toFixed(2)}×`],
    ['Final score', b.finalScore.toFixed(2)],
  ];
  return (
    <div className="priority-breakdown">
      <p className="priority-breakdown-formula">
        final = base × purpose × demand × time × urgency
      </p>
      <ul className="priority-breakdown-list">
        {rows.map(([k, v]) => (
          <li key={k}>
            <span>{k}</span>
            <span>{v}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function BookingsPage() {
  const { user, isAdmin } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState<BookingStatus | undefined>('PENDING');
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadBookings();
    loadResources();
  }, [page, statusFilter, isAdmin]);

  const loadBookings = async () => {
    try {
      const data = isAdmin
        ? await apiService.getBookings(page, 10, undefined, statusFilter)
        : await apiService.getMyBookings(page, 10);
      setBookings(data.data);
      setTotalPages(data.meta.totalPages);
    } catch (error) {
      console.error('Failed to load bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadResources = async () => {
    try {
      const data = await apiService.getResources(1, 100, undefined, true);
      setResources(data.data);
    } catch (error) {
      console.error('Failed to load resources:', error);
    }
  };

  const handleStatusUpdate = async (id: string, status: BookingStatus, reason?: string) => {
    try {
      await apiService.updateBookingStatus(id, status, reason);
      loadBookings();
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handleCancel = async (id: string) => {
    if (window.confirm('Are you sure you want to cancel this booking?')) {
      try {
        await apiService.cancelBooking(id);
        loadBookings();
      } catch (error) {
        console.error('Failed to cancel booking:', error);
      }
    }
  };

  const weeklyOverview = useMemo(() => {
    const start = startOfDay(new Date());
    const days = Array.from({ length: 7 }).map((_, idx) => {
      const date = addDays(start, idx);
      const dayBookings = bookings.filter((b) =>
        isSameDay(new Date(b.startTime), date)
      );
      return { date, bookings: dayBookings };
    });
    return days;
  }, [bookings]);

  return (
    <div className="bookings-page">
      <div className="page-header">
        <h1>{isAdmin ? 'All Bookings' : 'My Bookings'}</h1>
        {!isAdmin && (
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            New Booking
          </button>
        )}
      </div>

      {isAdmin && (
        <div className="filters">
          <label>Filter by Status:</label>
          <select
            value={statusFilter || ''}
            onChange={(e) => setStatusFilter(e.target.value as BookingStatus || undefined)}
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
      )}

      <div className="bookings-list">
        {bookings.length === 0 ? (
          <div className="empty-state">
            <p>No bookings found.</p>
            {!isAdmin && (
              <button
                className="btn btn-primary"
                onClick={() => setShowCreateModal(true)}
              >
                Create Your First Booking
              </button>
            )}
          </div>
        ) : (
          bookings.map((booking) => (
            <div key={booking.id} className="booking-card">
              <div className="booking-card-header">
                <div>
                  <h3>{booking.resource?.name}</h3>
                  <p className="booking-user">
                    {isAdmin && booking.user && (
                      <>By: {booking.user.firstName} {booking.user.lastName} ({booking.user.role})</>
                    )}
                  </p>
                </div>
                <span className={`status status-${booking.status.toLowerCase()}`}>
                  {booking.status}
                </span>
              </div>
              <div className="booking-details">
                <p><strong>Purpose:</strong> {booking.purpose}</p>
                <p>
                  <strong>Time:</strong>{' '}
                  {format(new Date(booking.startTime), 'MMM dd, yyyy HH:mm')} -{' '}
                  {format(new Date(booking.endTime), 'HH:mm')}
                </p>
                {(() => {
                  const bd = parsePriorityBreakdown(booking.priorityBreakdown);
                  if (bd) {
                    return <PriorityBreakdownSummary b={bd} />;
                  }
                  return (
                    <>
                      {(booking.priorityScore !== undefined && booking.priorityScore !== null) && (
                        <p><strong>Priority Score:</strong> {booking.priorityScore.toFixed(2)}</p>
                      )}
                      {(booking.priorityResourceDemand !== undefined &&
                        booking.priorityResourceDemand !== null) && (
                        <p>
                          <strong>Resource demand (0–1):</strong>{' '}
                          {booking.priorityResourceDemand.toFixed(2)}
                        </p>
                      )}
                      {(booking.priorityDemandFactor !== undefined &&
                        booking.priorityDemandFactor !== null) && (
                        <p>
                          <strong>Demand factor:</strong> {booking.priorityDemandFactor.toFixed(3)}×
                        </p>
                      )}
                    </>
                  );
                })()}
                {booking.rejectedReason && (
                  <p className="rejected-reason"><strong>Reason:</strong> {booking.rejectedReason}</p>
                )}
              </div>
              <div className="booking-actions">
                {isAdmin && booking.status === 'PENDING' && (
                  <>
                    <button
                      className="btn btn-success"
                      onClick={() => handleStatusUpdate(booking.id, 'APPROVED')}
                    >
                      Approve
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => {
                        const reason = prompt('Rejection reason:');
                        if (reason) {
                          handleStatusUpdate(booking.id, 'REJECTED', reason);
                        }
                      }}
                    >
                      Reject
                    </button>
                  </>
                )}
                {!isAdmin && booking.status !== 'COMPLETED' && booking.status !== 'CANCELLED' && (
                  <button
                    className="btn btn-danger"
                    onClick={() => handleCancel(booking.id)}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <section className="booking-calendar">
        <h2>Weekly Booking Overview</h2>
        <p className="booking-calendar-subtitle">
          Quick glance of upcoming bookings grouped by day. This visually demonstrates how the
          interval conflict and priority algorithms impact the actual schedule.
        </p>
        <div className="booking-calendar-grid">
          {weeklyOverview.map(({ date, bookings: dayBookings }) => (
            <div key={date.toISOString()} className="booking-calendar-column">
              <div className="booking-calendar-day">
                <span className="booking-calendar-day-name">
                  {format(date, 'EEE')}
                </span>
                <span className="booking-calendar-day-date">
                  {format(date, 'dd MMM')}
                </span>
              </div>
              <div className="booking-calendar-slot-list">
                {dayBookings.length === 0 ? (
                  <div className="booking-calendar-empty">No bookings</div>
                ) : (
                  dayBookings.map((booking) => (
                    <div
                      key={booking.id}
                      className={`booking-calendar-slot status-${booking.status.toLowerCase()}`}
                    >
                      <div className="booking-calendar-slot-time">
                        {format(new Date(booking.startTime), 'HH:mm')}–{format(
                          new Date(booking.endTime),
                          'HH:mm'
                        )}
                      </div>
                      <div className="booking-calendar-slot-title">
                        {booking.resource?.name || 'Resource'}
                      </div>
                      <div className="booking-calendar-slot-meta">
                        {booking.priorityScore !== undefined &&
                          booking.priorityScore !== null && (
                            <span>Priority {booking.priorityScore.toFixed(1)}</span>
                          )}
                        <span>{booking.status}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="btn btn-secondary"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </button>
          <span>Page {page} of {totalPages}</span>
          <button
            className="btn btn-secondary"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next
          </button>
        </div>
      )}

      {showCreateModal && (
        <CreateBookingModal
          resources={resources}
          onClose={() => {
            setShowCreateModal(false);
            loadBookings();
          }}
        />
      )}
    </div>
  );
}

function CreateBookingModal({
  resources,
  onClose,
}: {
  resources: Resource[];
  onClose: () => void;
}) {
  const [formData, setFormData] = useState({
    resourceId: '',
    date: '',
    startTime: '',
    endTime: '',
    purpose: '',
    urgency: 'MEDIUM' as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState<Booking | null>(null);

  const noResources = resources.length === 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!formData.date || !formData.startTime || !formData.endTime) {
        setError('Please select a date, start time, and end time.');
        setLoading(false);
        return;
      }

      const start = new Date(`${formData.date}T${formData.startTime}`);
      const end = new Date(`${formData.date}T${formData.endTime}`);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        setError('The selected date or time is not valid.');
        setLoading(false);
        return;
      }

      if (end <= start) {
        setError('End time must be after start time.');
        setLoading(false);
        return;
      }

      try {
        const booking = await apiService.createBooking({
          ...formData,
          startTime: start.toISOString(),
          endTime: end.toISOString(),
        });
        setCreated(booking);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to create booking');
      } finally {
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  };

  const createdBd = created ? parsePriorityBreakdown(created.priorityBreakdown) : null;

  if (created && createdBd) {
    return (
      <div className="modal-overlay" onClick={() => { setCreated(null); onClose(); }}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <h2>Booking created</h2>
          <p className="modal-success-lead">Priority breakdown (same as stored on this booking):</p>
          <PriorityBreakdownSummary b={createdBd} />
          <div className="modal-actions">
            <button type="button" className="btn btn-primary" onClick={() => { setCreated(null); onClose(); }}>
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (created) {
    return (
      <div className="modal-overlay" onClick={() => { setCreated(null); onClose(); }}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <h2>Booking created</h2>
          <p>Priority score: {created.priorityScore?.toFixed(2) ?? '—'}</p>
          <div className="modal-actions">
            <button type="button" className="btn btn-primary" onClick={() => { setCreated(null); onClose(); }}>
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>Create New Booking</h2>
        {noResources && (
          <div className="modal-info">
            <p>
              There are currently no active resources to book. Please ask an administrator to
              configure classrooms, labs or equipment in the <strong>Resources</strong> section
              first.
            </p>
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Resource *</label>
            <select
              value={formData.resourceId}
              onChange={(e) => setFormData({ ...formData, resourceId: e.target.value })}
              required
              disabled={noResources}
            >
              <option value="">
                {noResources ? 'No active resources available' : 'Select a resource'}
              </option>
              {resources.map((resource) => (
                <option key={resource.id} value={resource.id}>
                  {resource.name} ({resource.category})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Date *</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Start Time *</label>
            <input
              type="time"
              value={formData.startTime}
              onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>End Time *</label>
            <input
              type="time"
              value={formData.endTime}
              onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Purpose *</label>
            <input
              type="text"
              value={formData.purpose}
              onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Urgency</label>
            <select
              value={formData.urgency}
              onChange={(e) => setFormData({ ...formData, urgency: e.target.value as any })}
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>
          {error && <div className="error">{error}</div>}
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading || noResources}>
              {loading ? 'Creating...' : 'Create Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
