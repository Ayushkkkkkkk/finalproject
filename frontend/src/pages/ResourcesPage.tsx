import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import type { Resource, ResourceCategory } from '../types';
import './ResourcesPage.css';

export default function ResourcesPage() {
  const { isAdmin } = useAuth();
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState<ResourceCategory | undefined>();
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadResources();
  }, [page, categoryFilter]);

  const loadResources = async () => {
    try {
      const data = await apiService.getResources(page, 10, categoryFilter, true);
      setResources(data.data);
      setTotalPages(data.meta.totalPages);
    } catch (error) {
      console.error('Failed to load resources:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="resources-page">
      <div className="page-header">
        <h1>Campus Resources</h1>
        {isAdmin && (
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            Add Resource
          </button>
        )}
      </div>

      <div className="resources-toolbar">
        <div className="filters">
          <label>Filter by Category:</label>
          <select
            value={categoryFilter || ''}
            onChange={(e) => setCategoryFilter(e.target.value as ResourceCategory || undefined)}
          >
            <option value="">All Categories</option>
            <option value="CLASSROOM">Classroom</option>
            <option value="LAB">Lab</option>
            <option value="SEMINAR_HALL">Seminar Hall</option>
            <option value="EQUIPMENT">Equipment</option>
          </select>
        </div>
        {!loading && (
          <div className="resources-summary-chip">
            {resources.length === 0
              ? 'No active resources available yet'
              : `${resources.length} active resource${resources.length > 1 ? 's' : ''} found`}
          </div>
        )}
      </div>

      {loading ? (
        <div className="resources-skeleton">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : resources.length === 0 ? (
        <div className="resources-empty-state">
          <h2>No resources configured</h2>
          <p>
            The campus inventory is empty. {isAdmin ? 'Create classrooms, labs, seminar halls and equipment to make them bookable.' : 'Please contact an admin to add classrooms, labs or equipment before making a booking.'}
          </p>
          {isAdmin && (
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              Add first resource
            </button>
          )}
        </div>
      ) : (
        <div className="resources-grid">
          {resources.map((resource) => (
            <div key={resource.id} className="resource-card">
              <div className="resource-card-header">
                <div>
                  <h3>{resource.name}</h3>
                  <p className="resource-meta">
                    {resource.category} •{' '}
                    {resource.capacity ? `${resource.capacity} seats` : 'Flexible capacity'}
                  </p>
                </div>
                <span className={`status-pill ${resource.isActive ? 'status-available' : 'status-unavailable'}`}>
                  {resource.isActive ? 'Available' : 'Unavailable'}
                </span>
              </div>
              {resource.description && (
                <p className="resource-description">{resource.description}</p>
              )}
              <div className="resource-details">
                {resource.location && (
                  <p>📍 {resource.location}</p>
                )}
                {resource.equipmentType && (
                  <p>🔧 Type: {resource.equipmentType}</p>
                )}
                {resource._count?.bookings !== undefined && (
                  <p>📊 Total bookings: {resource._count.bookings}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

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

      {showCreateModal && isAdmin && (
        <CreateResourceModal
          onClose={() => {
            setShowCreateModal(false);
            loadResources();
          }}
        />
      )}
    </div>
  );
}

function CreateResourceModal({ onClose }: { onClose: () => void }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'CLASSROOM' as ResourceCategory,
    capacity: '',
    location: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await apiService.createResource({
        ...formData,
        capacity: formData.capacity ? parseInt(formData.capacity) : undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create resource');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>Create New Resource</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Category *</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value as ResourceCategory })}
              required
            >
              <option value="CLASSROOM">Classroom</option>
              <option value="LAB">Lab</option>
              <option value="SEMINAR_HALL">Seminar Hall</option>
              <option value="EQUIPMENT">Equipment</option>
            </select>
          </div>
          <div className="form-group">
            <label>Capacity</label>
            <input
              type="number"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Location</label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            />
          </div>
          {error && <div className="error">{error}</div>}
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
