/**
 * ALGORITHM 2: Priority-Based Resource Allocation Algorithm
 * 
 * This algorithm assigns priority scores to booking requests based on multiple factors:
 * - User role hierarchy (Admin > Faculty > Student)
 * - Loyalty factor: reward for booking history (adds to base score, capped)
 * - Purpose/urgency of booking
 * - Resource demand: normalized load on the resource, then a demand multiplier by role
 * - Time-based factors
 * 
 * Algorithm Approach:
 * 1. Calculate base priority from user role
 * 2. Apply purpose multipliers
 * 3. Factor in resource demand
 * 4. Apply time-based adjustments
 * 5. Sort and allocate based on final scores
 * 
 * Time Complexity: O(n log n) for sorting n requests
 * Space Complexity: O(n) for storing scores
 */

export enum UserRole {
  ADMIN = 'ADMIN',
  FACULTY = 'FACULTY',
  STUDENT = 'STUDENT'
}

export enum BookingPurpose {
  EXAM = 'EXAM',
  CLASS = 'CLASS',
  RESEARCH = 'RESEARCH',
  PRESENTATION = 'PRESENTATION',
  PRACTICAL = 'PRACTICAL',
  MEETING = 'MEETING',
  OTHER = 'OTHER'
}

export interface BookingRequest {
  userId: string;
  userRole: UserRole;
  resourceId: string;
  purpose: BookingPurpose;
  startTime: Date;
  endTime: Date;
  urgency?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  previousBookings?: number; // User's booking history count
}

export interface PriorityScore {
  request: BookingRequest;
  /** Points from role alone (ROLE_WEIGHTS). */
  roleWeight: number;
  /** Loyalty: bonus points from previous bookings, capped (see calculateLoyaltyBonus). */
  loyaltyBonus: number;
  /** roleWeight + loyaltyBonus — multiplied by purpose, demand, time, urgency. */
  baseScore: number;
  purposeMultiplier: number;
  /** Demand on resource in [0, 1] from recent booking count (see calculateResourceDemand). */
  resourceDemandNormalized: number;
  /** Multiplier derived from resourceDemandNormalized and user role (see calculateDemandFactor). */
  demandFactor: number;
  timeFactor: number;
  urgencyMultiplier: number;
  finalScore: number;
  rank: number;
}

/** Stored on booking + shown after create — all factors in one place. */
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

export interface AllocationResult {
  allocations: PriorityScore[];
  rejected: PriorityScore[];
  summary: {
    totalRequests: number;
    allocated: number;
    rejected: number;
  };
}

/**
 * Priority-Based Resource Allocation Algorithm
 * Implements fair resource allocation with priority scoring
 */
export class PriorityAllocationAlgorithm {
  // Base priority weights by role
  private static readonly ROLE_WEIGHTS: Record<UserRole, number> = {
    [UserRole.ADMIN]: 100,
    [UserRole.FACULTY]: 70,
    [UserRole.STUDENT]: 40
  };

  // Purpose multipliers (higher = more priority)
  private static readonly PURPOSE_MULTIPLIERS: Record<BookingPurpose, number> = {
    [BookingPurpose.EXAM]: 1.5,
    [BookingPurpose.CLASS]: 1.3,
    [BookingPurpose.RESEARCH]: 1.2,
    [BookingPurpose.PRESENTATION]: 1.1,
    [BookingPurpose.PRACTICAL]: 1.15,
    [BookingPurpose.MEETING]: 1.0,
    [BookingPurpose.OTHER]: 0.9
  };

  // Urgency multipliers
  private static readonly URGENCY_MULTIPLIERS = {
    CRITICAL: 1.5,
    HIGH: 1.3,
    MEDIUM: 1.1,
    LOW: 1.0
  };

  /**
   * Main allocation algorithm
   * Calculates priority scores and allocates resources
   * 
   * @param requests - Array of booking requests
   * @param resourceDemand - Current demand level for the resource (0-1)
   * @param maxCapacity - Maximum concurrent bookings allowed
   * @returns AllocationResult with sorted allocations
   */
  static allocateResources(
    requests: BookingRequest[],
    resourceDemand: number = 0.5,
    maxCapacity: number = 1
  ): AllocationResult {
    if (requests.length === 0) {
      return {
        allocations: [],
        rejected: [],
        summary: { totalRequests: 0, allocated: 0, rejected: 0 }
      };
    }

    const normalizedDemand = Math.max(0, Math.min(1, resourceDemand));

    // Calculate priority scores for all requests
    const scoredRequests: PriorityScore[] = requests.map((request) => {
      const roleWeight = this.getRoleWeight(request);
      const loyaltyBonus = this.calculateLoyaltyBonus(request);
      const baseScore = roleWeight + loyaltyBonus;
      const purposeMultiplier = this.getPurposeMultiplier(request.purpose);
      const demandFactor = this.calculateDemandFactor(normalizedDemand, request);
      const timeFactor = this.calculateTimeFactor(request);
      const urgencyMultiplier = request.urgency 
        ? this.URGENCY_MULTIPLIERS[request.urgency] 
        : 1.0;

      const finalScore = 
        baseScore * 
        purposeMultiplier * 
        demandFactor * 
        timeFactor * 
        urgencyMultiplier;

      return {
        request,
        roleWeight,
        loyaltyBonus,
        baseScore,
        purposeMultiplier,
        resourceDemandNormalized: normalizedDemand,
        demandFactor,
        timeFactor,
        urgencyMultiplier,
        finalScore,
        rank: 0 // Will be set after sorting
      };
    });

    // Sort by final score (descending) - higher score = higher priority
    scoredRequests.sort((a, b) => b.finalScore - a.finalScore);

    // Assign ranks
    scoredRequests.forEach((score, index) => {
      score.rank = index + 1;
    });

    // Allocate based on capacity
    const allocations = scoredRequests.slice(0, maxCapacity);
    const rejected = scoredRequests.slice(maxCapacity);

    return {
      allocations,
      rejected,
      summary: {
        totalRequests: requests.length,
        allocated: allocations.length,
        rejected: rejected.length
      }
    };
  }

  /**
   * Role-only weight (before loyalty).
   */
  private static getRoleWeight(request: BookingRequest): number {
    return this.ROLE_WEIGHTS[request.userRole] || 0;
  }

  /**
   * Loyalty factor: rewards users who have used the system before.
   * Each past booking adds 0.5 points, capped at 10 (so heavy users plateau).
   */
  private static calculateLoyaltyBonus(request: BookingRequest): number {
    return Math.min((request.previousBookings || 0) * 0.5, 10);
  }

  /**
   * Get purpose multiplier
   */
  private static getPurposeMultiplier(purpose: BookingPurpose): number {
    return this.PURPOSE_MULTIPLIERS[purpose] || 1.0;
  }

  /**
   * Demand factor: multiplier using normalized resource load [0, 1].
   * When the resource is busy, Admin/Faculty get a small extra boost; Students unchanged.
   */
  private static calculateDemandFactor(
    normalizedDemand: number,
    request: BookingRequest
  ): number {
    if (request.userRole === UserRole.ADMIN) {
      return 1.0 + normalizedDemand * 0.1;
    }
    if (request.userRole === UserRole.FACULTY) {
      return 1.0 + normalizedDemand * 0.05;
    }
    return 1.0;
  }

  /**
   * Calculate time-based factor
   * Earlier bookings get slight priority (first-come advantage)
   * But this is balanced by other factors
   */
  private static calculateTimeFactor(request: BookingRequest): number {
    const now = new Date();
    const hoursUntilBooking = (request.startTime.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    // Bookings far in advance get slight bonus (planning)
    if (hoursUntilBooking > 168) { // > 1 week
      return 1.05;
    } else if (hoursUntilBooking > 24) { // > 1 day
      return 1.0;
    } else if (hoursUntilBooking > 0) { // Same day
      return 0.95; // Slight penalty for last-minute
    }
    
    return 0.9; // Past bookings
  }

  /**
   * Calculate resource demand level based on booking history
   * 
   * @param totalBookings - Total bookings for this resource
   * @param timeWindowDays - Time window to consider
   * @returns Demand level (0-1)
   */
  static calculateResourceDemand(
    totalBookings: number,
    timeWindowDays: number = 7
  ): number {
    // Normalize: assume 10 bookings per week = high demand
    const normalized = Math.min(totalBookings / (timeWindowDays * 1.43), 1.0);
    return normalized;
  }

  /**
   * Get priority explanation for a request
   * Useful for transparency and debugging
   */
  static explainPriority(score: PriorityScore): string {
    return `
Priority Score Breakdown:
- Role Weight: ${score.roleWeight.toFixed(2)}
- Loyalty Bonus: ${score.loyaltyBonus.toFixed(2)} (from previous bookings)
- Base Score (role + loyalty): ${score.baseScore.toFixed(2)}
- Purpose Multiplier: ${score.purposeMultiplier.toFixed(2)}x
- Resource demand (normalized 0–1): ${score.resourceDemandNormalized.toFixed(2)}
- Demand Factor: ${score.demandFactor.toFixed(2)}x
- Time Factor: ${score.timeFactor.toFixed(2)}x
- Urgency Multiplier: ${score.urgencyMultiplier.toFixed(2)}x
- Final Score: ${score.finalScore.toFixed(2)}
- Rank: ${score.rank}
    `.trim();
  }

  /** Flat object for DB / API — same numbers used in finalScore. */
  static toBreakdownSnapshot(score: PriorityScore): PriorityBreakdownSnapshot {
    return {
      roleWeight: score.roleWeight,
      loyaltyBonus: score.loyaltyBonus,
      baseScore: score.baseScore,
      purposeMultiplier: score.purposeMultiplier,
      resourceDemand: score.resourceDemandNormalized,
      demandFactor: score.demandFactor,
      timeFactor: score.timeFactor,
      urgencyMultiplier: score.urgencyMultiplier,
      finalScore: score.finalScore
    };
  }
}
