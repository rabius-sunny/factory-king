import { NextRequest } from 'next/server'
import { requireAuth } from '../../../../backend/lib/auth'
import { db } from '../../../../backend/lib/db'
import { asyncHandler, response } from '../../../../backend/lib/response'
import { updateSaleSchema } from '../../../../backend/lib/validations'

// GET /api/sales/[id]
export const GET = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request);

    const sale = await db.sale.findUnique({
      where: { id: params.id },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            contactPerson: true,
            email: true,
            phone: true
          }
        },
        saleItems: {
          include: {
            paperType: {
              select: {
                id: true,
                name: true,
                description: true
              }
            }
          }
        }
      }
    });

    if (!sale) {
      return response.notFound('Sale not found');
    }

    return response.success(sale);
  }
);

// PUT /api/sales/[id]
export const PUT = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request);
    const body = await request.json();

    const validatedData = updateSaleSchema.parse(body);

    const existingSale = await db.sale.findUnique({
      where: { id: params.id }
    });

    if (!existingSale) {
      return response.error('Sale not found', 404);
    }

    const sale = await db.sale.update({
      where: { id: params.id },
      data: validatedData,
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            contactPerson: true
          }
        },
        saleItems: {
          include: {
            paperType: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    return response.updated(sale, 'Sale updated successfully');
  }
);

// DELETE /api/sales/[id]
export const DELETE = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request);

    const existingSale = await db.sale.findUnique({
      where: { id: params.id },
      include: {
        saleItems: true
      }
    });

    if (!existingSale) {
      return response.notFound('Sale not found');
    }

    // Check if sale is already delivered
    if (existingSale.deliveryStatus === 'DELIVERED') {
      return response.badRequest(
        'Cannot delete delivered sale. Contact administrator.'
      );
    }

    // Delete in transaction to ensure data consistency
    await db.$transaction(async (tx) => {
      // Restore inventory for each sale item
      for (const item of existingSale.saleItems) {
        const inventoryItem = await tx.inventoryItem.findFirst({
          where: {
            paperTypeId: item.paperTypeId,
            size: item.size
          }
        });

        if (inventoryItem) {
          await tx.inventoryItem.update({
            where: { id: inventoryItem.id },
            data: {
              quantityKg: {
                increment: item.quantityKg
              }
            }
          });
        }
      }

      // Delete sale items first
      await tx.saleItem.deleteMany({
        where: { saleId: params.id }
      });

      // Delete sale
      await tx.sale.delete({
        where: { id: params.id }
      });
    });

    return response.deleted('Sale deleted successfully and inventory restored');
  }
);
