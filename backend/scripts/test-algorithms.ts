/**
 * Quick manual check for Algorithm 1 (conflict) and Algorithm 2 (priority).
 * Run: npm run test:algorithms   (from backend/)
 */

import { IntervalConflictDetector } from '../src/algorithms/interval-conflict';
import {
  PriorityAllocationAlgorithm,
  BookingRequest,
  UserRole,
  BookingPurpose
} from '../src/algorithms/priority-allocation';

function section(title: string) {
  console.log('\n' + '='.repeat(60));
  console.log(title);
  console.log('='.repeat(60));
}

// --- Algorithm 1: interval conflict ---
section('ALGORITHM 1: Interval conflict');

const existing = [
  {
    startTime: new Date('2026-05-01T10:00:00Z'),
    endTime: new Date('2026-05-01T12:00:00Z')
  }
];

const overlapping = {
  startTime: new Date('2026-05-01T11:00:00Z'),
  endTime: new Date('2026-05-01T13:00:00Z')
};
const noOverlap = {
  startTime: new Date('2026-05-01T14:00:00Z'),
  endTime: new Date('2026-05-01T15:00:00Z')
};

const bad = {
  startTime: new Date('2026-05-01T16:00:00Z'),
  endTime: new Date('2026-05-01T15:00:00Z')
};

console.log('Overlap case (should conflict):', IntervalConflictDetector.detectConflict(overlapping, existing));
console.log('No overlap (should be ok):', IntervalConflictDetector.detectConflict(noOverlap, existing));
console.log('Invalid interval start>=end (should conflict):', IntervalConflictDetector.detectConflict(bad, []));

// --- Algorithm 2: priority (loyalty + demand) ---
section('ALGORITHM 2: Priority — loyalty bonus');

const base = (prev: number) =>
  ({
    userId: 'u1',
    userRole: UserRole.STUDENT,
    resourceId: 'r1',
    purpose: BookingPurpose.CLASS,
    startTime: new Date(Date.now() + 48 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 50 * 60 * 60 * 1000),
    previousBookings: prev
  }) as BookingRequest;

const lowHistory = PriorityAllocationAlgorithm.allocateResources([base(0)], 0.2, 1);
const highHistory = PriorityAllocationAlgorithm.allocateResources([base(20)], 0.2, 1);
console.log('Student, 0 past bookings — baseScore:', lowHistory.allocations[0]?.baseScore);
console.log('Student, 20 past bookings — baseScore:', highHistory.allocations[0]?.baseScore, '(loyalty adds up to cap)');

section('ALGORITHM 2: Priority — demand factor (same purpose/time, different roles)');

const demand = 0.9; // busy resource
const mk = (role: UserRole) =>
  ({
    userId: 'u',
    userRole: role,
    resourceId: 'r1',
    purpose: BookingPurpose.MEETING,
    startTime: new Date(Date.now() + 48 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 49 * 60 * 60 * 1000),
    previousBookings: 0
  }) as BookingRequest;

const admin = PriorityAllocationAlgorithm.allocateResources([mk(UserRole.ADMIN)], demand, 1);
const faculty = PriorityAllocationAlgorithm.allocateResources([mk(UserRole.FACULTY)], demand, 1);
const student = PriorityAllocationAlgorithm.allocateResources([mk(UserRole.STUDENT)], demand, 1);

console.log('Normalized demand used:', admin.allocations[0]?.resourceDemandNormalized);
console.log('ADMIN   demandFactor:', admin.allocations[0]?.demandFactor, 'finalScore:', admin.allocations[0]?.finalScore);
console.log('FACULTY demandFactor:', faculty.allocations[0]?.demandFactor, 'finalScore:', faculty.allocations[0]?.finalScore);
console.log('STUDENT demandFactor:', student.allocations[0]?.demandFactor, 'finalScore:', student.allocations[0]?.finalScore);

section('ALGORITHM 2: Ranking two requests (who wins one slot)');

const a: BookingRequest = {
  userId: 'student-a',
  userRole: UserRole.STUDENT,
  resourceId: 'r1',
  purpose: BookingPurpose.EXAM,
  startTime: new Date(Date.now() + 48 * 60 * 60 * 1000),
  endTime: new Date(Date.now() + 49 * 60 * 60 * 1000),
  previousBookings: 0
};

const b: BookingRequest = {
  userId: 'student-b',
  userRole: UserRole.STUDENT,
  resourceId: 'r1',
  purpose: BookingPurpose.OTHER,
  startTime: new Date(Date.now() + 48 * 60 * 60 * 1000),
  endTime: new Date(Date.now() + 49 * 60 * 60 * 1000),
  previousBookings: 10
};

const race = PriorityAllocationAlgorithm.allocateResources([a, b], 0.5, 1);
console.log('Winner (rank 1):', race.allocations[0]?.request.userId, 'score:', race.allocations[0]?.finalScore);
console.log('Rejected:', race.rejected[0]?.request.userId, 'score:', race.rejected[0]?.finalScore);
console.log('Explain winner:\n', PriorityAllocationAlgorithm.explainPriority(race.allocations[0]!));

console.log('\nDone.\n');
