import { prismaService } from '../prisma/prisma.service';
import { BookingStatus, Prisma, UserRole } from '@prisma/client';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';
import { IntervalConflictDetector, TimeInterval } from '../algorithms/interval-conflict';
import {
  PriorityAllocationAlgorithm,
  BookingRequest as PriorityBookingRequest,
  UserRole as PriorityUserRole,
  BookingPurpose
} from '../algorithms/priority-allocation';

export interface CreateBookingDto {
  resourceId: string;
  startTime: Date;
  endTime: Date;
  purpose: string;
  urgency?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface UpdateBookingStatusDto {
  status: BookingStatus;
  rejectedReason?: string;
}

/**
 * BookingsService - Manages booking requests and approvals
 * Integrates conflict detection and priority allocation algorithms
 */
export class BookingsService {
  /**
   * Create a new booking request
   * ALGORITHM INTEGRATION: Uses IntervalConflictDetector to prevent conflicts
   */
  async create(userId: string, dto: CreateBookingDto) {
    const now = new Date();
    const requestStart = new Date(dto.startTime);
    const requestEnd = new Date(dto.endTime);

    if (isNaN(requestStart.getTime()) || isNaN(requestEnd.getTime())) {
      throw new Error('Invalid booking date/time');
    }

    if (requestStart <= now) {
      throw new Error('Booking start time must be in the future');
    }

    if (requestEnd <= requestStart) {
      throw new Error('End time must be after start time');
    }

    // Get user to check role
    const user = await prismaService.client.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Get resource
    const resource = await prismaService.client.resource.findUnique({
      where: { id: dto.resourceId }
    });

    if (!resource) {
      throw new Error('Resource not found');
    }

    if (!resource.isActive) {
      throw new Error('Resource is not available');
    }

    // ALGORITHM 1: Check for time conflicts
    const existingBookings = await prismaService.client.booking.findMany({
      where: {
        resourceId: dto.resourceId,
        status: {
          in: [BookingStatus.PENDING, BookingStatus.APPROVED]
        }
      }
    });

    const newInterval: TimeInterval = {
      startTime: requestStart,
      endTime: requestEnd
    };

    const existingIntervals: TimeInterval[] = existingBookings.map(b => ({
      startTime: b.startTime,
      endTime: b.endTime,
      bookingId: b.id
    }));

    const conflictResult = IntervalConflictDetector.detectConflict(
      newInterval,
      existingIntervals
    );

    if (conflictResult.hasConflict) {
      throw new Error(
        `Time conflict detected: ${conflictResult.conflictDetails || 'Resource already booked at this time'}`
      );
    }

    // ALGORITHM 2: Calculate priority score
    const priorityRequest: PriorityBookingRequest = {
      userId,
      userRole: this.mapUserRole(user.role),
      resourceId: dto.resourceId,
      purpose: this.mapPurpose(dto.purpose),
      startTime: requestStart,
      endTime: requestEnd,
      urgency: dto.urgency || 'MEDIUM'
    };

    // Get user's previous bookings count
    const previousBookings = await prismaService.client.booking.count({
      where: { userId }
    });
    priorityRequest.previousBookings = previousBookings;

    // Calculate resource demand
    const totalBookings = await prismaService.client.booking.count({
      where: {
        resourceId: dto.resourceId,
        startTime: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        }
      }
    });
    const resourceDemand = PriorityAllocationAlgorithm.calculateResourceDemand(totalBookings, 7);

    // Get priority allocation result
    const allocationResult = PriorityAllocationAlgorithm.allocateResources(
      [priorityRequest],
      resourceDemand,
      1
    );

    const scored = allocationResult.allocations[0];
    const priorityScore = scored?.finalScore || 0;
    const breakdown =
      scored != null
        ? PriorityAllocationAlgorithm.toBreakdownSnapshot(scored)
        : null;

    // Create booking
    const booking = await prismaService.client.booking.create({
      data: {
        userId,
        resourceId: dto.resourceId,
        startTime: requestStart,
        endTime: requestEnd,
        purpose: dto.purpose,
        status: BookingStatus.PENDING,
        priority: Math.round(priorityScore),
        priorityScore: priorityScore,
        priorityResourceDemand: scored?.resourceDemandNormalized ?? null,
        priorityDemandFactor: scored?.demandFactor ?? null,
        priorityBreakdown:
          breakdown != null
            ? (breakdown as unknown as Prisma.InputJsonValue)
            : Prisma.JsonNull
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true
          }
        },
        resource: {
          select: {
            id: true,
            name: true,
            category: true,
            location: true
          }
        }
      }
    });

    return booking;
  }

  /**
   * Get all bookings with pagination
   */
  async findAll(
    filters: {
      userId?: string;
      resourceId?: string;
      status?: BookingStatus;
    } = {},
    pagination: PaginationDto = {}
  ): Promise<PaginatedResponse<any>> {
    const page = pagination.page || 1;
    const limit = pagination.limit || 10;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filters.userId) where.userId = filters.userId;
    if (filters.resourceId) where.resourceId = filters.resourceId;
    if (filters.status) where.status = filters.status;

    const [bookings, total] = await Promise.all([
      prismaService.client.booking.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              role: true
            }
          },
          resource: {
            select: {
              id: true,
              name: true,
              category: true,
              location: true
            }
          }
        },
        orderBy: {
          priorityScore: 'desc' // Sort by priority
        }
      }),
      prismaService.client.booking.count({ where })
    ]);

    return {
      data: bookings,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get booking by ID
   */
  async findOne(id: string) {
    const booking = await prismaService.client.booking.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            department: true
          }
        },
        resource: true
      }
    });

    if (!booking) {
      throw new Error('Booking not found');
    }

    return booking;
  }

  /**
   * Update booking status (Admin only for approval/rejection)
   */
  async updateStatus(id: string, adminId: string, dto: UpdateBookingStatusDto) {
    const booking = await prismaService.client.booking.findUnique({
      where: { id }
    });

    if (!booking) {
      throw new Error('Booking not found');
    }

    const updateData: any = {
      status: dto.status
    };

    if (dto.status === BookingStatus.APPROVED) {
      updateData.approvedBy = adminId;
    } else if (dto.status === BookingStatus.REJECTED) {
      updateData.rejectedReason = dto.rejectedReason || 'No reason provided';
    } else if (dto.status === BookingStatus.COMPLETED) {
      updateData.completedAt = new Date();
    }

    const updated = await prismaService.client.booking.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        },
        resource: {
          select: {
            id: true,
            name: true,
            category: true
          }
        }
      }
    });

    return updated;
  }

  /**
   * Cancel booking (user can cancel their own)
   */
  async cancel(id: string, userId: string) {
    const booking = await prismaService.client.booking.findUnique({
      where: { id }
    });

    if (!booking) {
      throw new Error('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new Error('You can only cancel your own bookings');
    }

    if (booking.status === BookingStatus.COMPLETED) {
      throw new Error('Cannot cancel completed booking');
    }

    const updated = await prismaService.client.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED }
    });

    return updated;
  }

  /**
   * Get user's bookings
   */
  async findByUser(userId: string, pagination: PaginationDto = {}) {
    return this.findAll({ userId }, pagination);
  }

  /**
   * Get pending bookings (for admin approval)
   */
  async findPending(pagination: PaginationDto = {}) {
    return this.findAll({ status: BookingStatus.PENDING }, pagination);
  }

  /**
   * Map Prisma UserRole to algorithm UserRole
   */
  private mapUserRole(role: UserRole): PriorityUserRole {
    return role as PriorityUserRole;
  }

  /**
   * Map purpose string to BookingPurpose enum
   */
  private mapPurpose(purpose: string): BookingPurpose {
    const upperPurpose = purpose.toUpperCase();
    if (Object.values(BookingPurpose).includes(upperPurpose as BookingPurpose)) {
      return upperPurpose as BookingPurpose;
    }
    return BookingPurpose.OTHER;
  }
}

/**
 * Auto-complete bookings whose approved time window has already ended.
 * This is used by a scheduler in server startup to keep statuses up-to-date.
 */
export async function autoCompleteExpiredBookings(): Promise<number> {
  const result = await prismaService.client.booking.updateMany({
    where: {
      status: BookingStatus.APPROVED,
      endTime: {
        lt: new Date()
      }
    },
    data: {
      status: BookingStatus.COMPLETED,
      completedAt: new Date()
    }
  });

  return result.count;
}

/**
 * Auto-expire pending bookings once their startTime has passed and they were not approved.
 * This prevents stale pending requests from blocking future bookings forever.
 */
export async function autoExpireStalePendingBookings(): Promise<number> {
  const result = await prismaService.client.booking.updateMany({
    where: {
      status: BookingStatus.PENDING,
      startTime: {
        lt: new Date()
      }
    },
    data: {
      status: BookingStatus.CANCELLED,
      rejectedReason: 'Auto-expired: not approved before start time'
    }
  });

  return result.count;
}
