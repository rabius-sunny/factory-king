import { NextRequest } from 'next/server'
import { AuditLogger } from '../../../backend/lib/audit'
import { requireAuth } from '../../../backend/lib/auth'
import { db } from '../../../backend/lib/db'
import {
  asyncHandler,
  calculatePagination,
  getPaginationQuery,
  response
} from '../../../backend/lib/response'
import {
  createVendorSchema,
  paginationSchema,
  searchSchema
} from '../../../backend/lib/validations'

// GET /api/vendors
export const GET = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest)
  const url = new URL(request.url)

  const queryParams = {
    page: parseInt(url.searchParams.get('page') || '1'),
    limit: parseInt(url.searchParams.get('limit') || '10'),
    query: url.searchParams.get('query') || undefined
  }

  const { page, limit, query } = paginationSchema.merge(searchSchema).parse(queryParams)

  const where = query
    ? {
        OR: [
          { name: { contains: query, mode: 'insensitive' as const } },
          { contactPerson: { contains: query, mode: 'insensitive' as const } },
          { email: { contains: query, mode: 'insensitive' as const } },
          { phone: { contains: query, mode: 'insensitive' as const } }
        ]
      }
    : {}

  const [vendors, total] = await Promise.all([
    db.vendor.findMany({
      where,
      ...getPaginationQuery(page, limit),
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            purchases: true
          }
        },
        purchases: {
          select: {
            totalAmount: true
          },
          where: {
            createdAt: {
              gte: new Date(new Date().getFullYear(), 0, 1) // This year
            }
          }
        }
      }
    }),
    db.vendor.count({ where })
  ])

  // Calculate total purchase amounts
  const enrichedVendors = vendors.map((vendor: any) => ({
    ...vendor,
    totalPurchasesThisYear: vendor.purchases.reduce(
      (sum: number, purchase: any) => sum + Number(purchase.totalAmount),
      0
    ),
    purchases: undefined // Remove the detailed purchases from response
  }))

  const pagination = calculatePagination(page, limit, total)

  return response.success(enrichedVendors, 'Vendors retrieved successfully', pagination)
})

// POST /api/vendors
export const POST = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest, ['ADMIN', 'MANAGER'])
  const body = await request.json()
  const vendorData = createVendorSchema.parse(body)

  const vendor = await db.vendor.create({
    data: vendorData,
    include: {
      _count: {
        select: {
          purchases: true
        }
      }
    }
  })

  // Log creation
  await AuditLogger.logCreate('VENDOR', vendor.id, vendorData, user.id, request as any)

  return response.created(vendor, 'Vendor created successfully')
})
