import { Router, Response } from 'express';
import { ResourcesService } from './resources.service';
import { AuthGuard, AuthRequest } from '../common/guards/auth.guard';
import { ResourceCategory } from '@prisma/client';

const router = Router();
const resourcesService = new ResourcesService();

/**
 * POST /resources
 * Create a new resource (Admin only)
 */
router.post(
  '/',
  AuthGuard.verifyToken,
  AuthGuard.requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const resource = await resourcesService.create(req.body);
      res.status(201).json(resource);
    } catch (error: any) {
      res.status(400).json({ message: error.message || 'Failed to create resource' });
    }
  }
);

/**
 * GET /resources
 * Get all resources
 */
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const category = req.query.category as ResourceCategory | undefined;
    const isActive = req.query.isActive === 'true' ? true : req.query.isActive === 'false' ? false : undefined;

    const result = await resourcesService.findAll(
      { category, isActive },
      { page, limit }
    );
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to fetch resources' });
  }
});

/**
 * GET /resources/available
 * Get available (active) resources
 */
router.get('/available', async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await resourcesService.findAvailable({ page, limit });
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to fetch resources' });
  }
});

/**
 * GET /resources/:id
 * Get resource by ID
 */
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const resource = await resourcesService.findOne(req.params.id);
    res.json(resource);
  } catch (error: any) {
    res.status(404).json({ message: error.message || 'Resource not found' });
  }
});

/**
 * PUT /resources/:id
 * Update resource (Admin only)
 */
router.put(
  '/:id',
  AuthGuard.verifyToken,
  AuthGuard.requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const updated = await resourcesService.update(req.params.id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ message: error.message || 'Failed to update resource' });
    }
  }
);

/**
 * DELETE /resources/:id
 * Delete resource (Admin only)
 */
router.delete(
  '/:id',
  AuthGuard.verifyToken,
  AuthGuard.requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const result = await resourcesService.remove(req.params.id);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ message: error.message || 'Failed to delete resource' });
    }
  }
);

/**
 * GET /resources/category/:category
 * Get resources by category
 */
router.get('/category/:category', async (req: AuthRequest, res: Response) => {
  try {
    const category = req.params.category as ResourceCategory;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await resourcesService.findByCategory(category, { page, limit });
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to fetch resources' });
  }
});

export default router;
