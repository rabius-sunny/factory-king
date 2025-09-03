import { NextRequest } from 'next/server'
import { requireAuth } from '../../../../backend/lib/auth'
import { db } from '../../../../backend/lib/db'
import { asyncHandler, response } from '../../../../backend/lib/response'
import { updateVendorSchema } from '../../../../backend/lib/validations'

// GET /api/vendors/[id]
export const GET = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)

    const vendor = await db.vendor.findUnique({
      where: { id: params.id },
      include: {
        purchases: {
          select: {
            id: true,
            invoiceNumber: true,
            purchaseDate: true,
            totalAmount: true,
            paymentStatus: true
          },
          orderBy: { purchaseDate: 'desc' },
          take: 10
        }
      }
    })

    if (!vendor) {
      return response.notFound('Vendor not found')
    }

    return response.success(vendor)
  }
)

// PUT /api/vendors/[id]
export const PUT = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)
    const body = await request.json()

    const validatedData = updateVendorSchema.parse(body)

    const existingVendor = await db.vendor.findUnique({
      where: { id: params.id }
    })

    if (!existingVendor) {
      return response.notFound('Vendor not found')
    }

    const vendor = await db.vendor.update({
      where: { id: params.id },
      data: validatedData
    })

    return response.updated(vendor, 'Vendor updated successfully')
  }
)

// DELETE /api/vendors/[id]
export const DELETE = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)

    const existingVendor = await db.vendor.findUnique({
      where: { id: params.id },
      include: {
        purchases: { take: 1 }
      }
    })

    if (!existingVendor) {
      return response.notFound('Vendor not found')
    }

    // Check if vendor has any purchases
    if (existingVendor.purchases.length > 0) {
      return response.badRequest(
        'Cannot delete vendor with existing purchases. Set as inactive instead.'
      )
    }

    await db.vendor.delete({
      where: { id: params.id }
    })

    return response.deleted('Vendor deleted successfully')
  }
)
