import { Router, Request, Response } from 'express';
import { AuthService, RegisterDto, LoginDto } from './auth.service';
import { AuthGuard, AuthRequest } from '../common/guards/auth.guard';
import { prismaService } from '../prisma/prisma.service';

const router = Router();
const authService = new AuthService();
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const nameRegex = /^[A-Za-z\s'-]{2,50}$/;

function validateRegisterDto(dto: RegisterDto): string | null {
  if (!dto.email || !dto.password || !dto.firstName || !dto.lastName) {
    return 'Missing required fields';
  }

  if (!emailRegex.test(dto.email.trim())) {
    return 'Please enter a valid email address';
  }

  if (dto.password.length < 6) {
    return 'Password must be at least 6 characters long';
  }

  if (!nameRegex.test(dto.firstName.trim())) {
    return 'First name must be 2-50 characters and contain only letters';
  }

  if (!nameRegex.test(dto.lastName.trim())) {
    return 'Last name must be 2-50 characters and contain only letters';
  }

  if (dto.department && dto.department.trim().length < 2) {
    return 'Department must be at least 2 characters long';
  }

  return null;
}

function validateLoginDto(dto: LoginDto): string | null {
  if (!dto.email || !dto.password) {
    return 'Email and password required';
  }

  if (!emailRegex.test(dto.email.trim())) {
    return 'Please enter a valid email address';
  }

  return null;
}

/**
 * POST /auth/register
 * Register a new user
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    const dto: RegisterDto = req.body;

    const validationError = validateRegisterDto(dto);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const result = await authService.register(dto);
    res.status(201).json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Registration failed' });
  }
});

/**
 * POST /auth/login
 * Login user
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    const dto: LoginDto = req.body;

    const validationError = validateLoginDto(dto);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const result = await authService.login(dto);
    res.json(result);
  } catch (error: any) {
    res.status(401).json({ message: error.message || 'Login failed' });
  }
});

/**
 * GET /auth/me
 * Get current user info
 */
router.get('/me', AuthGuard.verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prismaService.client.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        department: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to fetch user' });
  }
});

export default router;
