import { prismaService } from '../prisma/prisma.service';
import { ResourceCategory, BookingStatus } from '@prisma/client';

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

/**
 * AnalyticsService - Provides usage analytics and insights
 * Implements data aggregation for dashboard
 */
export class AnalyticsService {
  /**
   * Get most used resources
   */
  async getMostUsedResources(limit: number = 10): Promise<UsageStats[]> {
    const resources = await prismaService.client.resource.findMany({
      where: { isActive: true },
      include: {
        bookings: {
          where: {
            status: {
              in: [BookingStatus.APPROVED, BookingStatus.COMPLETED]
            }
          }
        }
      }
    });

    const stats: UsageStats[] = resources.map(resource => {
      const bookings = resource.bookings;
      const totalBookings = bookings.length;
      
      const totalHours = bookings.reduce((sum, booking) => {
        const duration = (booking.endTime.getTime() - booking.startTime.getTime()) / (1000 * 60 * 60);
        return sum + duration;
      }, 0);

      const averageBookingDuration = totalBookings > 0 ? totalHours / totalBookings : 0;
      
      // Calculate utilization rate (assume 8 hours per day, 30 days)
      const maxPossibleHours = 8 * 30;
      const utilizationRate = maxPossibleHours > 0 ? (totalHours / maxPossibleHours) * 100 : 0;

      return {
        resourceId: resource.id,
        resourceName: resource.name,
        totalBookings,
        totalHours: Math.round(totalHours * 100) / 100,
        averageBookingDuration: Math.round(averageBookingDuration * 100) / 100,
        utilizationRate: Math.round(utilizationRate * 100) / 100
      };
    });

    return stats
      .sort((a, b) => b.totalBookings - a.totalBookings)
      .slice(0, limit);
  }

  /**
   * Get least used (underutilized) resources
   */
  async getLeastUsedResources(limit: number = 10): Promise<UsageStats[]> {
    const mostUsed = await this.getMostUsedResources(1000);
    return mostUsed
      .sort((a, b) => a.totalBookings - b.totalBookings)
      .slice(0, limit);
  }

  /**
   * Get peak usage hours
   */
  async getPeakHours(): Promise<PeakHours[]> {
    const bookings = await prismaService.client.booking.findMany({
      where: {
        status: {
          in: [BookingStatus.APPROVED, BookingStatus.COMPLETED]
        }
      },
      select: {
        startTime: true,
        resourceId: true
      }
    });

    // Group by hour
    const hourMap = new Map<number, { bookingCount: number; resourceSet: Set<string> }>();

    bookings.forEach(booking => {
      const hour = booking.startTime.getHours();
      const existing = hourMap.get(hour) || { bookingCount: 0, resourceSet: new Set() };
      existing.bookingCount++;
      existing.resourceSet.add(booking.resourceId);
      hourMap.set(hour, existing);
    });

    const peakHours: PeakHours[] = Array.from(hourMap.entries())
      .map(([hour, data]) => ({
        hour,
        bookingCount: data.bookingCount,
        resourceCount: data.resourceSet.size
      }))
      .sort((a, b) => b.bookingCount - a.bookingCount);

    return peakHours;
  }

  /**
   * Get category breakdown
   */
  async getCategoryBreakdown() {
    const resources = await prismaService.client.resource.findMany({
      where: { isActive: true },
      include: {
        bookings: {
          where: {
            status: {
              in: [BookingStatus.APPROVED, BookingStatus.COMPLETED]
            }
          }
        }
      }
    });

    const categoryMap = new Map<ResourceCategory, { totalBookings: number; resourceSet: Set<string> }>();

    resources.forEach(resource => {
      const existing = categoryMap.get(resource.category) || {
        totalBookings: 0,
        resourceSet: new Set()
      };
      existing.totalBookings += resource.bookings.length;
      existing.resourceSet.add(resource.id);
      categoryMap.set(resource.category, existing);
    });

    return Array.from(categoryMap.entries()).map(([category, data]) => ({
      category,
      totalBookings: data.totalBookings,
      totalResources: data.resourceSet.size
    }));
  }

  /**
   * Get comprehensive analytics dashboard data
   */
  async getDashboardAnalytics(): Promise<ResourceAnalytics> {
    const [mostUsed, leastUsed, peakHours, categoryBreakdown] = await Promise.all([
      this.getMostUsedResources(10),
      this.getLeastUsedResources(10),
      this.getPeakHours(),
      this.getCategoryBreakdown()
    ]);

    return {
      mostUsed,
      leastUsed,
      peakHours: peakHours.slice(0, 24), // All 24 hours
      categoryBreakdown
    };
  }

  /**
   * Get resource-specific analytics
   */
  async getResourceAnalytics(resourceId: string) {
    const resource = await prismaService.client.resource.findUnique({
      where: { id: resourceId },
      include: {
        bookings: {
          where: {
            status: {
              in: [BookingStatus.APPROVED, BookingStatus.COMPLETED]
            }
          },
          include: {
            user: {
              select: {
                role: true
              }
            }
          }
        }
      }
    });

    if (!resource) {
      throw new Error('Resource not found');
    }

    const bookings = resource.bookings;
    const totalBookings = bookings.length;
    const totalHours = bookings.reduce((sum, booking) => {
      const duration = (booking.endTime.getTime() - booking.startTime.getTime()) / (1000 * 60 * 60);
      return sum + duration;
    }, 0);

    // Group by user role
    const roleBreakdown = bookings.reduce((acc, booking) => {
      const role = booking.user.role;
      acc[role] = (acc[role] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Group by day of week
    const dayBreakdown = bookings.reduce((acc, booking) => {
      const day = booking.startTime.toLocaleDateString('en-US', { weekday: 'long' });
      acc[day] = (acc[day] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      resource: {
        id: resource.id,
        name: resource.name,
        category: resource.category
      },
      totalBookings,
      totalHours: Math.round(totalHours * 100) / 100,
      averageBookingDuration: totalBookings > 0 
        ? Math.round((totalHours / totalBookings) * 100) / 100 
        : 0,
      roleBreakdown,
      dayBreakdown
    };
  }
}
