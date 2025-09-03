import { NextRequest } from 'next/server'
import { requireAuth } from '../../../../backend/lib/auth'
import { db } from '../../../../backend/lib/db'
import { asyncHandler, response } from '../../../../backend/lib/response'
import { updateCustomerSchema } from '../../../../backend/lib/validations'

// GET /api/customers/[id]
export const GET = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)

    const customer = await db.customer.findUnique({
      where: { id: params.id },
      include: {
        sales: {
          select: {
            id: true,
            invoiceNumber: true,
            saleDate: true,
            totalAmount: true,
            paymentStatus: true,
            deliveryStatus: true
          },
          orderBy: { saleDate: 'desc' },
          take: 10
        }
      }
    })

    if (!customer) {
      return response.notFound('Customer not found')
    }

    return response.success(customer)
  }
)

// PUT /api/customers/[id]
export const PUT = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)
    const body = await request.json()

    const validatedData = updateCustomerSchema.parse(body)

    const existingCustomer = await db.customer.findUnique({
      where: { id: params.id }
    })

    if (!existingCustomer) {
      return response.notFound('Customer not found')
    }

    const customer = await db.customer.update({
      where: { id: params.id },
      data: validatedData
    })

    return response.updated(customer, 'Customer updated successfully')
  }
)

// DELETE /api/customers/[id]
export const DELETE = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)

    const existingCustomer = await db.customer.findUnique({
      where: { id: params.id },
      include: {
        sales: { take: 1 }
      }
    })

    if (!existingCustomer) {
      return response.notFound('Customer not found')
    }

    // Check if customer has any sales
    if (existingCustomer.sales.length > 0) {
      return response.badRequest(
        'Cannot delete customer with existing sales. Set as inactive instead.'
      )
    }

    await db.customer.delete({
      where: { id: params.id }
    })

    return response.deleted('Customer deleted successfully')
  }
)
