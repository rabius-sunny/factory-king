import { NextRequest } from 'next/server'
import { requireAuth } from '../../../../backend/lib/auth'
import { db } from '../../../../backend/lib/db'
import { asyncHandler, response } from '../../../../backend/lib/response'
import { updatePurchaseSchema } from '../../../../backend/lib/validations'

// GET /api/purchases/[id]
export const GET = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)

    const purchase = await db.purchase.findUnique({
      where: { id: params.id },
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
            contactPerson: true,
            email: true,
            phone: true
          }
        },
        purchaseItems: {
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
    })

    if (!purchase) {
      return response.notFound('Purchase not found')
    }

    return response.success(purchase)
  }
)

// PUT /api/purchases/[id]
export const PUT = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)
    const body = await request.json()

    const validatedData = updatePurchaseSchema.parse(body)

    const existingPurchase = await db.purchase.findUnique({
      where: { id: params.id }
    })

    if (!existingPurchase) {
      return response.notFound('Purchase not found')
    }

    const purchase = await db.purchase.update({
      where: { id: params.id },
      data: validatedData,
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
            contactPerson: true
          }
        },
        purchaseItems: {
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
    })

    return response.updated(purchase, 'Purchase updated successfully')
  }
)

// DELETE /api/purchases/[id]
export const DELETE = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)

    const existingPurchase = await db.purchase.findUnique({
      where: { id: params.id },
      include: {
        purchaseItems: true
      }
    })

    if (!existingPurchase) {
      return response.notFound('Purchase not found')
    }

    // Check if purchase is already paid
    if (existingPurchase.paymentStatus === 'PAID') {
      return response.badRequest('Cannot delete paid purchase. Contact administrator.')
    }

    // Delete in transaction to ensure data consistency
    await db.$transaction(async (tx) => {
      // Delete purchase items first
      await tx.purchaseItem.deleteMany({
        where: { purchaseId: params.id }
      })

      // Delete purchase
      await tx.purchase.delete({
        where: { id: params.id }
      })
    })

    return response.deleted('Purchase deleted successfully')
  }
)
