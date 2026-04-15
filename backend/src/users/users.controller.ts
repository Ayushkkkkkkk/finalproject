import { Router, Response } from 'express';
import { UsersService } from './users.service';
import { AuthGuard, AuthRequest } from '../common/guards/auth.guard';

const router = Router();
const usersService = new UsersService();

/**
 * GET /users
 * Get all users (Admin only)
 */
router.get(
  '/',
  AuthGuard.verifyToken,
  AuthGuard.requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await usersService.findAll({ page, limit });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to fetch users' });
    }
  }
);

/**
 * GET /users/:id
 * Get user by ID
 */
router.get(
  '/:id',
  AuthGuard.verifyToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Users can only view their own profile unless admin
      if (req.user!.role !== 'ADMIN' && req.user!.id !== req.params.id) {
        return res.status(403).json({ message: 'Access denied' });
      }

      const user = await usersService.findOne(req.params.id);
      res.json(user);
    } catch (error: any) {
      res.status(404).json({ message: error.message || 'User not found' });
    }
  }
);

/**
 * PUT /users/:id
 * Update user
 */
router.put(
  '/:id',
  AuthGuard.verifyToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Users can only update their own profile unless admin
      if (req.user!.role !== 'ADMIN' && req.user!.id !== req.params.id) {
        return res.status(403).json({ message: 'Access denied' });
      }

      // Only admin can change role
      if (req.body.role && req.user!.role !== 'ADMIN') {
        delete req.body.role;
      }

      const updated = await usersService.update(req.params.id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ message: error.message || 'Failed to update user' });
    }
  }
);

/**
 * DELETE /users/:id
 * Delete user (Admin only)
 */
router.delete(
  '/:id',
  AuthGuard.verifyToken,
  AuthGuard.requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const result = await usersService.remove(req.params.id);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ message: error.message || 'Failed to delete user' });
    }
  }
);

/**
 * GET /users/role/:role
 * Get users by role (Admin only)
 */
router.get(
  '/role/:role',
  AuthGuard.verifyToken,
  AuthGuard.requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const role = req.params.role as any;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await usersService.findByRole(role, { page, limit });
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ message: error.message || 'Failed to fetch users' });
    }
  }
);

export default router;
