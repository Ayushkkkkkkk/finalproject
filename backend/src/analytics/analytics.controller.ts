import { Router, Response } from 'express';
import { AnalyticsService } from './analytics.service';
import { AuthGuard, AuthRequest } from '../common/guards/auth.guard';

const router = Router();
const analyticsService = new AnalyticsService();

/**
 * GET /analytics/dashboard
 * Get comprehensive dashboard analytics (Admin only)
 */
router.get(
  '/dashboard',
  AuthGuard.verifyToken,
  AuthGuard.requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const analytics = await analyticsService.getDashboardAnalytics();
      res.json(analytics);
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to fetch analytics' });
    }
  }
);

/**
 * GET /analytics/most-used
 * Get most used resources
 */
router.get(
  '/most-used',
  AuthGuard.verifyToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const resources = await analyticsService.getMostUsedResources(limit);
      res.json(resources);
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to fetch analytics' });
    }
  }
);

/**
 * GET /analytics/least-used
 * Get underutilized resources (Admin only)
 */
router.get(
  '/least-used',
  AuthGuard.verifyToken,
  AuthGuard.requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const resources = await analyticsService.getLeastUsedResources(limit);
      res.json(resources);
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to fetch analytics' });
    }
  }
);

/**
 * GET /analytics/peak-hours
 * Get peak usage hours
 */
router.get(
  '/peak-hours',
  AuthGuard.verifyToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const peakHours = await analyticsService.getPeakHours();
      res.json(peakHours);
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to fetch analytics' });
    }
  }
);

/**
 * GET /analytics/category-breakdown
 * Get category breakdown
 */
router.get(
  '/category-breakdown',
  AuthGuard.verifyToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const breakdown = await analyticsService.getCategoryBreakdown();
      res.json(breakdown);
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to fetch analytics' });
    }
  }
);

/**
 * GET /analytics/resource/:id
 * Get resource-specific analytics
 */
router.get(
  '/resource/:id',
  AuthGuard.verifyToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const analytics = await analyticsService.getResourceAnalytics(req.params.id);
      res.json(analytics);
    } catch (error: any) {
      res.status(404).json({ message: error.message || 'Resource not found' });
    }
  }
);

export default router;
