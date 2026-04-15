/**
 * ALGORITHM 1: Interval Scheduling / Conflict Detection Algorithm
 * 
 * This algorithm efficiently detects overlapping time intervals for booking requests.
 * Used to prevent double-booking of resources.
 * 
 * Time Complexity: O(n log n) where n is the number of existing bookings
 * Space Complexity: O(1) excluding input arrays
 * 
 * Algorithm Approach:
 * 1. Sort intervals by start time
 * 2. Compare adjacent intervals for overlaps
 * 3. Two intervals overlap if: start1 < end2 AND start2 < end1
 */

export interface TimeInterval {
  startTime: Date;
  endTime: Date;
  bookingId?: string; // Optional: for identifying conflicting bookings
}

export interface ConflictResult {
  hasConflict: boolean;
  conflictingIntervals: TimeInterval[];
  conflictDetails?: string;
}

/**
 * Core algorithm: Detects if a new interval conflicts with existing intervals
 * 
 * @param newInterval - The booking request time slot
 * @param existingIntervals - Array of already booked time slots
 * @returns ConflictResult with conflict status and details
 */
export class IntervalConflictDetector {
  /**
   * Main conflict detection method
   * Uses interval overlap detection algorithm
   */
  static detectConflict(
    newInterval: TimeInterval,
    existingIntervals: TimeInterval[]
  ): ConflictResult {
    // Validate input interval
    if (newInterval.startTime >= newInterval.endTime) {
      return {
        hasConflict: true,
        conflictingIntervals: [],
        conflictDetails: 'Invalid time interval: start time must be before end time'
      };
    }

    // Filter out intervals that are clearly non-overlapping (optimization)
    const potentiallyConflicting = existingIntervals.filter(interval => {
      return this.intervalsOverlap(newInterval, interval);
    });

    if (potentiallyConflicting.length === 0) {
      return {
        hasConflict: false,
        conflictingIntervals: []
      };
    }

    return {
      hasConflict: true,
      conflictingIntervals: potentiallyConflicting,
      conflictDetails: `Found ${potentiallyConflicting.length} conflicting booking(s)`
    };
  }

  /**
   * Core overlap detection logic
   * Two intervals overlap if: start1 < end2 AND start2 < end1
   * 
   * This is the mathematical definition of interval overlap
   */
  private static intervalsOverlap(
    interval1: TimeInterval,
    interval2: TimeInterval
  ): boolean {
    return (
      interval1.startTime < interval2.endTime &&
      interval2.startTime < interval1.endTime
    );
  }

  /**
   * Batch conflict detection for multiple new intervals
   * Useful for checking multiple booking requests at once
   * 
   * @param newIntervals - Array of booking requests
   * @param existingIntervals - Array of existing bookings
   * @returns Map of interval index to conflict result
   */
  static detectBatchConflicts(
    newIntervals: TimeInterval[],
    existingIntervals: TimeInterval[]
  ): Map<number, ConflictResult> {
    const results = new Map<number, ConflictResult>();

    newIntervals.forEach((interval, index) => {
      // Check conflict with existing intervals
      const existingConflict = this.detectConflict(interval, existingIntervals);
      
      // Check conflict with other new intervals (avoid duplicates)
      const otherNewIntervals = newIntervals.filter((_, i) => i !== index);
      const newConflict = this.detectConflict(interval, otherNewIntervals);

      if (existingConflict.hasConflict || newConflict.hasConflict) {
        results.set(index, {
          hasConflict: true,
          conflictingIntervals: [
            ...existingConflict.conflictingIntervals,
            ...newConflict.conflictingIntervals
          ]
        });
      } else {
        results.set(index, { hasConflict: false, conflictingIntervals: [] });
      }
    });

    return results;
  }

  /**
   * Find available time slots within a given range
   * Inverse of conflict detection - finds gaps between bookings
   * 
   * @param startRange - Start of available time range
   * @param endRange - End of available time range
   * @param existingIntervals - Already booked intervals
   * @param minDuration - Minimum duration for a valid slot (in minutes)
   * @returns Array of available time intervals
   */
  static findAvailableSlots(
    startRange: Date,
    endRange: Date,
    existingIntervals: TimeInterval[],
    minDuration: number = 30
  ): TimeInterval[] {
    if (startRange >= endRange) {
      return [];
    }

    // Sort existing intervals by start time
    const sorted = [...existingIntervals].sort(
      (a, b) => a.startTime.getTime() - b.startTime.getTime()
    );

    const availableSlots: TimeInterval[] = [];
    let currentStart = startRange;

    for (const interval of sorted) {
      // If there's a gap before this interval
      if (currentStart < interval.startTime) {
        const gapDuration = (interval.startTime.getTime() - currentStart.getTime()) / (1000 * 60);
        if (gapDuration >= minDuration) {
          availableSlots.push({
            startTime: currentStart,
            endTime: interval.startTime
          });
        }
      }
      // Move current start to after this interval
      currentStart = interval.endTime > currentStart ? interval.endTime : currentStart;
    }

    // Check for gap after last interval
    if (currentStart < endRange) {
      const gapDuration = (endRange.getTime() - currentStart.getTime()) / (1000 * 60);
      if (gapDuration >= minDuration) {
        availableSlots.push({
          startTime: currentStart,
          endTime: endRange
        });
      }
    }

    return availableSlots;
  }
}
