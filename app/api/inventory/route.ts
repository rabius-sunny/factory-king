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
import { createInventoryItemSchema, inventoryQuerySchema } from '../../../backend/lib/validations'

// GET /api/inventory
export const GET = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest)
  const url = new URL(request.url)

  const queryParams = {
    page: parseInt(url.searchParams.get('page') || '1'),
    limit: parseInt(url.searchParams.get('limit') || '10'),
    query: url.searchParams.get('query') || undefined,
    lowStock: url.searchParams.get('lowStock') === 'true',
    paperTypeId: url.searchParams.get('paperTypeId') || undefined
  }

  const { page, limit, query, lowStock, paperTypeId } = inventoryQuerySchema.parse(queryParams)

  let where: any = {}

  if (query) {
    where.OR = [
      { paperType: { name: { contains: query, mode: 'insensitive' } } },
      { size: { contains: query, mode: 'insensitive' } },
      { location: { contains: query, mode: 'insensitive' } }
    ]
  }

  if (lowStock) {
    where.quantityKg = { lte: db.inventoryItem.fields.minStockLevel }
  }

  if (paperTypeId) {
    where.paperTypeId = paperTypeId
  }

  const [inventoryItems, total] = await Promise.all([
    db.inventoryItem.findMany({
      where,
      ...getPaginationQuery(page, limit),
      orderBy: { updatedAt: 'desc' },
      include: {
        paperType: {
          select: {
            id: true,
            name: true,
            description: true
          }
        },
        _count: {
          select: {
            stockAdjustments: true
          }
        }
      }
    }),
    db.inventoryItem.count({ where })
  ])

  // Calculate additional metrics
  const enrichedItems = inventoryItems.map((item: any) => ({
    ...item,
    totalValue: Number(item.quantityKg) * Number(item.unitCostPrice),
    stockStatus: Number(item.quantityKg) <= Number(item.minStockLevel) ? 'LOW' : 'NORMAL'
  }))

  const pagination = calculatePagination(page, limit, total)

  return response.success(enrichedItems, 'Inventory items retrieved successfully', pagination)
})

// POST /api/inventory
export const POST = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest, ['ADMIN', 'MANAGER'])
  const body = await request.json()
  const inventoryData = createInventoryItemSchema.parse(body)

  // Check if item already exists
  const existingItem = await db.inventoryItem.findFirst({
    where: {
      paperTypeId: inventoryData.paperTypeId,
      size: inventoryData.size
    }
  })

  if (existingItem) {
    return response.conflict('Inventory item with this paper type and size already exists')
  }

  // Verify paper type exists
  const paperType = await db.paperType.findUnique({
    where: { id: inventoryData.paperTypeId }
  })

  if (!paperType) {
    return response.notFound('Paper type not found')
  }

  const inventoryItem = await db.inventoryItem.create({
    data: {
      ...inventoryData,
      lastRestockDate: new Date()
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

  // Check for low stock alert
  if (Number(inventoryItem.quantityKg) <= Number(inventoryItem.minStockLevel)) {
    await db.inventoryAlert.create({
      data: {
        inventoryItemId: inventoryItem.id,
        alertType: 'LOW_STOCK',
        message: `Low stock alert: ${paperType.name} (${inventoryItem.size}) - Current: ${inventoryItem.quantityKg}kg, Min: ${inventoryItem.minStockLevel}kg`
      }
    })
  }

  // Log creation
  await AuditLogger.logCreate(
    'INVENTORY_ITEM',
    inventoryItem.id,
    inventoryData,
    user.id,
    request as any
  )

  return response.created(inventoryItem, 'Inventory item created successfully')
})
