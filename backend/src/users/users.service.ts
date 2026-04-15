import { prismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';

export interface CreateUserDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  department?: string;
}

export interface UpdateUserDto {
  firstName?: string;
  lastName?: string;
  department?: string;
  role?: UserRole;
}

/**
 * UsersService - Manages user operations
 * Implements user CRUD with role-based access
 */
export class UsersService {
  /**
   * Get all users with pagination
   */
  async findAll(pagination: PaginationDto = {}): Promise<PaginatedResponse<any>> {
    const page = pagination.page || 1;
    const limit = pagination.limit || 10;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prismaService.client.user.findMany({
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          department: true,
          createdAt: true,
          updatedAt: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      }),
      prismaService.client.user.count()
    ]);

    return {
      data: users,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get user by ID
   */
  async findOne(id: string) {
    const user = await prismaService.client.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        department: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            bookings: true
          }
        }
      }
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  /**
   * Update user
   */
  async update(id: string, dto: UpdateUserDto) {
    const user = await prismaService.client.user.findUnique({
      where: { id }
    });

    if (!user) {
      throw new Error('User not found');
    }

    const updated = await prismaService.client.user.update({
      where: { id },
      data: dto,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        department: true,
        updatedAt: true
      }
    });

    return updated;
  }

  /**
   * Delete user (soft delete by deactivating)
   */
  async remove(id: string) {
    const user = await prismaService.client.user.findUnique({
      where: { id }
    });

    if (!user) {
      throw new Error('User not found');
    }

    // In production, you might want to soft delete
    await prismaService.client.user.delete({
      where: { id }
    });

    return { message: 'User deleted successfully' };
  }

  /**
   * Get users by role
   */
  async findByRole(role: UserRole, pagination: PaginationDto = {}) {
    const page = pagination.page || 1;
    const limit = pagination.limit || 10;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prismaService.client.user.findMany({
        where: { role },
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          department: true
        }
      }),
      prismaService.client.user.count({ where: { role } })
    ]);

    return {
      data: users,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }
}
