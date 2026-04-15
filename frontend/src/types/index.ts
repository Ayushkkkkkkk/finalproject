export enum UserRole {
  ADMIN = 'ADMIN',
  FACULTY = 'FACULTY',
  STUDENT = 'STUDENT',
}

export enum BookingStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum ResourceCategory {
  CLASSROOM = 'CLASSROOM',
  LAB = 'LAB',
  SEMINAR_HALL = 'SEMINAR_HALL',
  EQUIPMENT = 'EQUIPMENT',
}

export enum EquipmentType {
  PROJECTOR = 'PROJECTOR',
  CAMERA = 'CAMERA',
  LAB_KIT = 'LAB_KIT',
  OTHER = 'OTHER',
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  department?: string | null;
  createdAt?: string;
}

export interface Resource {
  id: string;
  name: string;
  description?: string | null;
  category: ResourceCategory;
  capacity?: number | null;
  location?: string | null;
  isActive: boolean;
  equipmentType?: EquipmentType | null;
  serialNumber?: string | null;
  availabilityWindows?: Array<{
    day: string;
    startTime: string;
    endTime: string;
  }> | null;
  _count?: {
    bookings: number;
  };
}

/** Saved when a booking is created — all priority inputs in one object. */
export interface PriorityBreakdownSnapshot {
  roleWeight: number;
  loyaltyBonus: number;
  baseScore: number;
  purposeMultiplier: number;
  resourceDemand: number;
  demandFactor: number;
  timeFactor: number;
  urgencyMultiplier: number;
  finalScore: number;
}

export interface Booking {
  id: string;
  userId: string;
  resourceId: string;
  status: BookingStatus;
  startTime: string;
  endTime: string;
  purpose: string;
  priority: number;
  priorityScore?: number | null;
  /** 0–1 how busy this resource was in the last 7 days when this booking was made */
  priorityResourceDemand?: number | null;
  /** Multiplier from demand step (Admin/Faculty rise slightly when load is high; Students stay 1) */
  priorityDemandFactor?: number | null;
  priorityBreakdown?: PriorityBreakdownSnapshot | null;
  approvedBy?: string | null;
  rejectedReason?: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt?: string | null;
  user?: User;
  resource?: Resource;
}

export interface CreateBookingDto {
  resourceId: string;
  startTime: string;
  endTime: string;
  purpose: string;
  urgency?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UsageStats {
  resourceId: string;
  resourceName: string;
  totalBookings: number;
  totalHours: number;
  averageBookingDuration: number;
  utilizationRate: number;
}

export interface PeakHours {
  hour: number;
  bookingCount: number;
  resourceCount: number;
}

export interface ResourceAnalytics {
  mostUsed: UsageStats[];
  leastUsed: UsageStats[];
  peakHours: PeakHours[];
  categoryBreakdown: Array<{
    category: ResourceCategory;
    totalBookings: number;
    totalResources: number;
  }>;
}
