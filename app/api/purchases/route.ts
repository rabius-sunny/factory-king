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
import { createPurchaseSchema, purchaseQuerySchema } from '../../../backend/lib/validations'

// GET /api/purchases
export const GET = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest)
  const url = new URL(request.url)

  const queryParams = {
    page: parseInt(url.searchParams.get('page') || '1'),
    limit: parseInt(url.searchParams.get('limit') || '10'),
    query: url.searchParams.get('query') || undefined,
    startDate: url.searchParams.get('startDate') || undefined,
    endDate: url.searchParams.get('endDate') || undefined,
    vendorId: url.searchParams.get('vendorId') || undefined,
    paymentStatus: url.searchParams.get('paymentStatus') || undefined
  }

  const { page, limit, query, startDate, endDate, vendorId, paymentStatus } =
    purchaseQuerySchema.parse(queryParams)

  let where: any = {}

  if (query) {
    where.OR = [
      { invoiceNumber: { contains: query, mode: 'insensitive' } },
      { vendor: { name: { contains: query, mode: 'insensitive' } } },
      { notes: { contains: query, mode: 'insensitive' } }
    ]
  }

  if (startDate && endDate) {
    where.purchaseDate = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    }
  }

  if (vendorId) {
    where.vendorId = vendorId
  }

  if (paymentStatus) {
    where.paymentStatus = paymentStatus
  }

  const [purchases, total] = await Promise.all([
    db.purchase.findMany({
      where,
      ...getPaginationQuery(page, limit),
      orderBy: { purchaseDate: 'desc' },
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
        },
        _count: {
          select: {
            purchaseItems: true
          }
        }
      }
    }),
    db.purchase.count({ where })
  ])

  const pagination = calculatePagination(page, limit, total)

  return response.success(purchases, 'Purchases retrieved successfully', pagination)
})

// POST /api/purchases
export const POST = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest, ['ADMIN', 'MANAGER'])
  const body = await request.json()
  const purchaseData = createPurchaseSchema.parse(body)

  // Calculate total amount
  const totalAmount =
    purchaseData.items.reduce(
      (sum, item) => sum + Number(item.quantityKg) * Number(item.unitPrice),
      0
    ) +
    Number(purchaseData.taxAmount || 0) -
    Number(purchaseData.discountAmount || 0)

  // Verify vendor exists
  const vendor = await db.vendor.findUnique({
    where: { id: purchaseData.vendorId }
  })

  if (!vendor) {
    return response.notFound('Vendor not found')
  }

  // Verify all paper types exist
  const paperTypeIds = purchaseData.items.map((item) => item.paperTypeId)
  const paperTypes = await db.paperType.findMany({
    where: { id: { in: paperTypeIds } }
  })

  if (paperTypes.length !== paperTypeIds.length) {
    return response.error('One or more paper types not found', 400)
  }

  // Create purchase with items in transaction
  const result = await db.$transaction(async (tx: any) => {
    // Create purchase
    const purchase = await tx.purchase.create({
      data: {
        vendorId: purchaseData.vendorId,
        invoiceNumber: purchaseData.invoiceNumber,
        purchaseDate: new Date(purchaseData.purchaseDate),
        totalAmount,
        taxAmount: purchaseData.taxAmount || 0,
        discountAmount: purchaseData.discountAmount || 0,
        paymentMethod: purchaseData.paymentMethod,
        notes: purchaseData.notes
      }
    })

    // Create purchase items
    const purchaseItems = await Promise.all(
      purchaseData.items.map((item) =>
        tx.purchaseItem.create({
          data: {
            purchaseId: purchase.id,
            paperTypeId: item.paperTypeId,
            size: item.size,
            quantityKg: item.quantityKg,
            unitPrice: item.unitPrice,
            totalPrice: Number(item.quantityKg) * Number(item.unitPrice)
          }
        })
      )
    )

    // Update inventory for each item
    for (const item of purchaseData.items) {
      const existingInventory = await tx.inventoryItem.findFirst({
        where: {
          paperTypeId: item.paperTypeId,
          size: item.size
        }
      })

      if (existingInventory) {
        // Update existing inventory
        const newQuantity = Number(existingInventory.quantityKg) + Number(item.quantityKg)
        await tx.inventoryItem.update({
          where: { id: existingInventory.id },
          data: {
            quantityKg: newQuantity,
            unitCostPrice: item.unitPrice, // Update with latest price
            lastRestockDate: new Date()
          }
        })
      } else {
        // Create new inventory item if it doesn't exist
        await tx.inventoryItem.create({
          data: {
            paperTypeId: item.paperTypeId,
            size: item.size,
            quantityKg: item.quantityKg,
            minStockLevel: 100, // Default minimum stock level
            unitCostPrice: item.unitPrice,
            lastRestockDate: new Date()
          }
        })
      }
    }

    return { purchase, purchaseItems }
  })

  // Log creation
  await AuditLogger.logCreate(
    'PURCHASE',
    result.purchase.id,
    { ...purchaseData, totalAmount },
    user.id,
    request as any
  )

  return response.created(result.purchase, 'Purchase created successfully')
})
