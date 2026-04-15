import { Router, Response } from 'express';
import { BookingsService, CreateBookingDto, UpdateBookingStatusDto } from './bookings.service';
import { AuthGuard, AuthRequest } from '../common/guards/auth.guard';
import { BookingStatus } from '@prisma/client';

const router = Router();
const bookingsService = new BookingsService();

/**
 * POST /bookings
 * Create a new booking request
 */
router.post(
  '/',
  AuthGuard.verifyToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const dto: CreateBookingDto = {
        ...req.body,
        startTime: new Date(req.body.startTime),
        endTime: new Date(req.body.endTime)
      };

      if (!dto.resourceId || !dto.startTime || !dto.endTime || !dto.purpose) {
        return res.status(400).json({ message: 'Missing required fields' });
      }

      const booking = await bookingsService.create(req.user!.id, dto);
      res.status(201).json(booking);
    } catch (error: any) {
      res.status(400).json({ message: error.message || 'Failed to create booking' });
    }
  }
);

/**
 * GET /bookings
 * Get all bookings (filtered by user role)
 */
router.get(
  '/',
  AuthGuard.verifyToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const resourceId = req.query.resourceId as string | undefined;
      const status = req.query.status as BookingStatus | undefined;

      // Non-admins can only see their own bookings
      const filters: any = { resourceId, status };
      if (req.user!.role !== 'ADMIN') {
        filters.userId = req.user!.id;
      }

      const result = await bookingsService.findAll(filters, { page, limit });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to fetch bookings' });
    }
  }
);

/**
 * GET /bookings/pending
 * Get pending bookings (Admin only)
 */
router.get(
  '/pending',
  AuthGuard.verifyToken,
  AuthGuard.requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await bookingsService.findPending({ page, limit });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to fetch pending bookings' });
    }
  }
);

/**
 * GET /bookings/my
 * Get current user's bookings
 */
router.get(
  '/my',
  AuthGuard.verifyToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await bookingsService.findByUser(req.user!.id, { page, limit });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to fetch bookings' });
    }
  }
);

/**
 * GET /bookings/:id
 * Get booking by ID
 */
router.get(
  '/:id',
  AuthGuard.verifyToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const booking = await bookingsService.findOne(req.params.id);

      // Users can only view their own bookings unless admin
      if (req.user!.role !== 'ADMIN' && booking.userId !== req.user!.id) {
        return res.status(403).json({ message: 'Access denied' });
      }

      res.json(booking);
    } catch (error: any) {
      res.status(404).json({ message: error.message || 'Booking not found' });
    }
  }
);

/**
 * PUT /bookings/:id/status
 * Update booking status (Admin only)
 */
router.put(
  '/:id/status',
  AuthGuard.verifyToken,
  AuthGuard.requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const dto: UpdateBookingStatusDto = req.body;

      if (!dto.status) {
        return res.status(400).json({ message: 'Status is required' });
      }

      const updated = await bookingsService.updateStatus(
        req.params.id,
        req.user!.id,
        dto
      );
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ message: error.message || 'Failed to update booking status' });
    }
  }
);

/**
 * PUT /bookings/:id/cancel
 * Cancel booking
 */
router.put(
  '/:id/cancel',
  AuthGuard.verifyToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const updated = await bookingsService.cancel(req.params.id, req.user!.id);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ message: error.message || 'Failed to cancel booking' });
    }
  }
);

export default router;
