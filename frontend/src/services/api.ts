import axios, { AxiosInstance } from 'axios';
import type {
  AuthResponse,
  User,
  Resource,
  Booking,
  CreateBookingDto,
  PaginatedResponse,
  ResourceAnalytics,
  UsageStats,
  PeakHours,
  BookingStatus,
  ResourceCategory,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

class ApiService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add auth token to requests
    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle auth errors
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth
  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role?: string;
    department?: string;
  }): Promise<AuthResponse> {
    const response = await this.client.post('/auth/register', data);
    return response.data;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await this.client.post('/auth/login', { email, password });
    return response.data;
  }

  async getCurrentUser(): Promise<{ user: User }> {
    const response = await this.client.get('/auth/me');
    return response.data;
  }

  // Users
  async getUsers(page = 1, limit = 10): Promise<PaginatedResponse<User>> {
    const response = await this.client.get(`/users?page=${page}&limit=${limit}`);
    return response.data;
  }

  async getUser(id: string): Promise<User> {
    const response = await this.client.get(`/users/${id}`);
    return response.data;
  }

  // Resources
  async getResources(
    page = 1,
    limit = 10,
    category?: ResourceCategory,
    isActive?: boolean
  ): Promise<PaginatedResponse<Resource>> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    if (category) params.append('category', category);
    if (isActive !== undefined) params.append('isActive', isActive.toString());

    const response = await this.client.get(`/resources?${params}`);
    return response.data;
  }

  async getResource(id: string): Promise<Resource> {
    const response = await this.client.get(`/resources/${id}`);
    return response.data;
  }

  async createResource(data: Partial<Resource>): Promise<Resource> {
    const response = await this.client.post('/resources', data);
    return response.data;
  }

  async updateResource(id: string, data: Partial<Resource>): Promise<Resource> {
    const response = await this.client.put(`/resources/${id}`, data);
    return response.data;
  }

  async deleteResource(id: string): Promise<void> {
    await this.client.delete(`/resources/${id}`);
  }

  // Bookings
  async createBooking(data: CreateBookingDto): Promise<Booking> {
    const response = await this.client.post('/bookings', data);
    return response.data;
  }

  async getBookings(
    page = 1,
    limit = 10,
    resourceId?: string,
    status?: BookingStatus
  ): Promise<PaginatedResponse<Booking>> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    if (resourceId) params.append('resourceId', resourceId);
    if (status) params.append('status', status);

    const response = await this.client.get(`/bookings?${params}`);
    return response.data;
  }

  async getMyBookings(page = 1, limit = 10): Promise<PaginatedResponse<Booking>> {
    const response = await this.client.get(`/bookings/my?page=${page}&limit=${limit}`);
    return response.data;
  }

  async getPendingBookings(page = 1, limit = 10): Promise<PaginatedResponse<Booking>> {
    const response = await this.client.get(`/bookings/pending?page=${page}&limit=${limit}`);
    return response.data;
  }

  async getBooking(id: string): Promise<Booking> {
    const response = await this.client.get(`/bookings/${id}`);
    return response.data;
  }

  async updateBookingStatus(
    id: string,
    status: BookingStatus,
    rejectedReason?: string
  ): Promise<Booking> {
    const response = await this.client.put(`/bookings/${id}/status`, {
      status,
      rejectedReason,
    });
    return response.data;
  }

  async cancelBooking(id: string): Promise<Booking> {
    const response = await this.client.put(`/bookings/${id}/cancel`);
    return response.data;
  }

  // Analytics
  async getDashboardAnalytics(): Promise<ResourceAnalytics> {
    const response = await this.client.get('/analytics/dashboard');
    return response.data;
  }

  async getMostUsedResources(limit = 10): Promise<UsageStats[]> {
    const response = await this.client.get(`/analytics/most-used?limit=${limit}`);
    return response.data;
  }

  async getPeakHours(): Promise<PeakHours[]> {
    const response = await this.client.get('/analytics/peak-hours');
    return response.data;
  }

  async getResourceAnalytics(resourceId: string) {
    const response = await this.client.get(`/analytics/resource/${resourceId}`);
    return response.data;
  }
}

export const apiService = new ApiService();
