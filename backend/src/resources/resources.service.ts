import { prismaService } from '../prisma/prisma.service';
import { ResourceCategory, EquipmentType } from '@prisma/client';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';

export interface CreateResourceDto {
  name: string;
  description?: string;
  category: ResourceCategory;
  capacity?: number;
  location?: string;
  equipmentType?: EquipmentType;
  serialNumber?: string;
  availabilityWindows?: Array<{
    day: string;
    startTime: string;
    endTime: string;
  }>;
}

export interface UpdateResourceDto {
  name?: string;
  description?: string;
  category?: ResourceCategory;
  capacity?: number;
  location?: string;
  isActive?: boolean;
  equipmentType?: EquipmentType;
  serialNumber?: string;
  availabilityWindows?: Array<{
    day: string;
    startTime: string;
    endTime: string;
  }>;
}

/**
 * ResourcesService - Manages campus resources
 * Handles CRUD operations for classrooms, labs, halls, and equipment
 */
export class ResourcesService {
  /**
   * Create a new resource
   */
  async create(dto: CreateResourceDto) {
    const availabilityJson = dto.availabilityWindows
      ? JSON.stringify(dto.availabilityWindows)
      : null;

    const resource = await prismaService.client.resource.create({
      data: {
        name: dto.name,
        description: dto.description,
        category: dto.category,
        capacity: dto.capacity,
        location: dto.location,
        equipmentType: dto.equipmentType,
        serialNumber: dto.serialNumber,
        availabilityWindows: availabilityJson
      }
    });

    return this.formatResource(resource);
  }

  /**
   * Get all resources with pagination
   */
  async findAll(
    filters: {
      category?: ResourceCategory;
      isActive?: boolean;
    } = {},
    pagination: PaginationDto = {}
  ): Promise<PaginatedResponse<any>> {
    const page = pagination.page || 1;
    const limit = pagination.limit || 10;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filters.category) where.category = filters.category;
    if (filters.isActive !== undefined) where.isActive = filters.isActive;

    const [resources, total] = await Promise.all([
      prismaService.client.resource.findMany({
        where,
        skip,
        take: limit,
        include: {
          _count: {
            select: {
              bookings: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      }),
      prismaService.client.resource.count({ where })
    ]);

    return {
      data: resources.map(r => this.formatResource(r)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get resource by ID
   */
  async findOne(id: string) {
    const resource = await prismaService.client.resource.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            bookings: true
          }
        }
      }
    });

    if (!resource) {
      throw new Error('Resource not found');
    }

    return this.formatResource(resource);
  }

  /**
   * Update resource
   */
  async update(id: string, dto: UpdateResourceDto) {
    const resource = await prismaService.client.resource.findUnique({
      where: { id }
    });

    if (!resource) {
      throw new Error('Resource not found');
    }

    const updateData: any = { ...dto };
    if (dto.availabilityWindows) {
      updateData.availabilityWindows = JSON.stringify(dto.availabilityWindows);
    }

    const updated = await prismaService.client.resource.update({
      where: { id },
      data: updateData
    });

    return this.formatResource(updated);
  }

  /**
   * Delete resource (soft delete by deactivating)
   */
  async remove(id: string) {
    const resource = await prismaService.client.resource.findUnique({
      where: { id }
    });

    if (!resource) {
      throw new Error('Resource not found');
    }

    // Soft delete by deactivating
    await prismaService.client.resource.update({
      where: { id },
      data: { isActive: false }
    });

    return { message: 'Resource deactivated successfully' };
  }

  /**
   * Get resources by category
   */
  async findByCategory(category: ResourceCategory, pagination: PaginationDto = {}) {
    return this.findAll({ category }, pagination);
  }

  /**
   * Get available resources (active only)
   */
  async findAvailable(pagination: PaginationDto = {}) {
    return this.findAll({ isActive: true }, pagination);
  }

  /**
   * Format resource with parsed availability windows
   */
  private formatResource(resource: any) {
    return {
      ...resource,
      availabilityWindows: resource.availabilityWindows
        ? JSON.parse(resource.availabilityWindows)
        : null
    };
  }
}
