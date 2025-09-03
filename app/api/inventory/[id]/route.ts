import { NextRequest } from 'next/server'
import { requireAuth } from '../../../../backend/lib/auth'
import { db } from '../../../../backend/lib/db'
import { asyncHandler, response } from '../../../../backend/lib/response'
import { updateInventoryItemSchema } from '../../../../backend/lib/validations'

// GET /api/inventory/[id]
export const GET = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)

    const inventoryItem = await db.inventoryItem.findUnique({
      where: { id: params.id },
      include: {
        paperType: {
          select: {
            id: true,
            name: true,
            description: true
          }
        },
        stockAdjustments: {
          select: {
            id: true,
            adjustmentType: true,
            quantityKg: true,
            reason: true,
            adjustedBy: true,
            createdAt: true
          },
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    })

    if (!inventoryItem) {
      return response.notFound('Inventory item not found')
    }

    return response.success(inventoryItem)
  }
)

// PUT /api/inventory/[id]
export const PUT = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)
    const body = await request.json()

    const validatedData = updateInventoryItemSchema.parse(body)

    const existingItem = await db.inventoryItem.findUnique({
      where: { id: params.id }
    })

    if (!existingItem) {
      return response.notFound('Inventory item not found')
    }

    const inventoryItem = await db.inventoryItem.update({
      where: { id: params.id },
      data: {
        ...validatedData,
        lastRestockDate:
          validatedData.quantityKg && validatedData.quantityKg > existingItem.quantityKg.toNumber()
            ? new Date()
            : existingItem.lastRestockDate
      },
      include: {
        paperType: {
          select: {
            id: true,
            name: true,
            description: true
          }
        }
      }
    })

    return response.updated(inventoryItem, 'Inventory item updated successfully')
  }
)

// DELETE /api/inventory/[id]
export const DELETE = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)

    const existingItem = await db.inventoryItem.findUnique({
      where: { id: params.id }
    })

    if (!existingItem) {
      return response.notFound('Inventory item not found')
    }

    // Check if there's any stock remaining
    if (existingItem.quantityKg.toNumber() > 0) {
      return response.badRequest(
        'Cannot delete inventory item with remaining stock. Adjust stock to zero first.'
      )
    }

    await db.inventoryItem.delete({
      where: { id: params.id }
    })

    return response.deleted('Inventory item deleted successfully')
  }
)
