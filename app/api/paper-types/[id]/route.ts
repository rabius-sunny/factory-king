import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { response, asyncHandler } from '@/lib/response';
import { requireAuth } from '@/lib/auth';
import { updatePaperTypeSchema, idSchema } from '@/lib/validations';
import { AuditLogger } from '@/lib/audit';

// GET /api/paper-types/[id]
export const GET = asyncHandler(
  async (request: Request, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request as NextRequest);
    const { id } = params;

    idSchema.parse(id);

    const paperType = await db.paperType.findUnique({
      where: { id },
      include: {
        inventoryItems: {
          select: {
            id: true,
            size: true,
            quantityKg: true,
            minStockLevel: true,
            unitCostPrice: true,
            location: true
          }
        },
        _count: {
          select: {
            inventoryItems: true,
            purchaseItems: true,
            saleItems: true
          }
        }
      }
    });

    if (!paperType) {
      return response.notFound('Paper type not found');
    }

    return response.success(paperType, 'Paper type retrieved successfully');
  }
);

// PUT /api/paper-types/[id]
export const PUT = asyncHandler(
  async (request: Request, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request as NextRequest, [
      'ADMIN',
      'MANAGER'
    ]);
    const { id } = params;
    const body = await request.json();

    idSchema.parse(id);
    const paperTypeData = updatePaperTypeSchema.parse(body);

    // Get existing paper type for audit log
    const existingPaperType = await db.paperType.findUnique({
      where: { id }
    });

    if (!existingPaperType) {
      return response.notFound('Paper type not found');
    }

    const updatedPaperType = await db.paperType.update({
      where: { id },
      data: paperTypeData,
      include: {
        _count: {
          select: {
            inventoryItems: true
          }
        }
      }
    });

    // Log update
    await AuditLogger.logUpdate(
      'PAPER_TYPE',
      id,
      existingPaperType,
      updatedPaperType,
      user.id,
      request as any
    );

    return response.updated(
      updatedPaperType,
      'Paper type updated successfully'
    );
  }
);

// DELETE /api/paper-types/[id]
export const DELETE = asyncHandler(
  async (request: Request, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request as NextRequest, ['ADMIN']);
    const { id } = params;

    idSchema.parse(id);

    // Check if paper type has inventory items
    const inventoryCount = await db.inventoryItem.count({
      where: { paperTypeId: id }
    });

    if (inventoryCount > 0) {
      return response.error(
        'Cannot delete paper type with existing inventory items',
        400
      );
    }

    // Get existing paper type for audit log
    const existingPaperType = await db.paperType.findUnique({
      where: { id }
    });

    if (!existingPaperType) {
      return response.notFound('Paper type not found');
    }

    await db.paperType.delete({
      where: { id }
    });

    // Log deletion
    await AuditLogger.logDelete(
      'PAPER_TYPE',
      id,
      existingPaperType,
      user.id,
      request as any
    );

    return response.deleted('Paper type deleted successfully');
  }
);
