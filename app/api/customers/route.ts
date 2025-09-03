import { NextRequest } from 'next/server'
import { requireAuth } from '../../../backend/lib/auth'
import { db } from '../../../backend/lib/db'
import { asyncHandler, response } from '../../../backend/lib/response'
import { createCustomerSchema } from '../../../backend/lib/validations'

// GET /api/customers
export const GET = asyncHandler(async (request: NextRequest) => {
  const user = await requireAuth(request)
  const { searchParams } = new URL(request.url)

  const page = parseInt(searchParams.get('page') || '1')
  const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 100)
  const query = searchParams.get('query') || ''
  const isActive = searchParams.get('isActive')

  const skip = (page - 1) * limit

  // Build where clause
  const where: any = {}

  if (query) {
    where.OR = [
      { name: { contains: query, mode: 'insensitive' } },
      { contactPerson: { contains: query, mode: 'insensitive' } },
      { email: { contains: query, mode: 'insensitive' } },
      { phone: { contains: query, mode: 'insensitive' } }
    ]
  }

  if (isActive !== null) {
    where.isActive = isActive === 'true'
  }

  const [customers, total] = await Promise.all([
    db.customer.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' }
    }),
    db.customer.count({ where })
  ])

  return response.success({
    data: customers,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  })
})

// POST /api/customers
export const POST = asyncHandler(async (request: NextRequest) => {
  const user = await requireAuth(request)
  const body = await request.json()

  const validatedData = createCustomerSchema.parse(body)

  const customer = await db.customer.create({
    data: validatedData
  })

  return response.created(customer, 'Customer created successfully')
})
