import { NextRequest } from 'next/server'
import { AuditLogger } from '../../../../backend/lib/audit'
import { requireAuth } from '../../../../backend/lib/auth'
import { db } from '../../../../backend/lib/db'
import { asyncHandler, response } from '../../../../backend/lib/response'
import { stockAdjustmentSchema } from '../../../../backend/lib/validations'

// POST /api/inventory/adjust-stock
export const POST = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest, ['ADMIN', 'MANAGER'])
  const body = await request.json()
  const adjustmentData = stockAdjustmentSchema.parse(body)

  // Get current inventory item
  const inventoryItem = await db.inventoryItem.findUnique({
    where: { id: adjustmentData.inventoryItemId },
    include: {
      paperType: {
        select: {
          name: true
        }
      }
    }
  })

  if (!inventoryItem) {
    return response.notFound('Inventory item not found')
  }

  const currentQuantity = Number(inventoryItem.quantityKg)
  const adjustmentQuantity = Number(adjustmentData.quantityKg)

  let newQuantity: number
  switch (adjustmentData.adjustmentType) {
    case 'INCREASE':
      newQuantity = currentQuantity + adjustmentQuantity
      break
    case 'DECREASE':
    case 'DAMAGE':
      newQuantity = Math.max(0, currentQuantity - adjustmentQuantity)
      break
    case 'RETURN':
      newQuantity = currentQuantity + adjustmentQuantity
      break
    case 'CORRECTION':
      newQuantity = adjustmentQuantity // Set to exact amount
      break
    default:
      throw new Error('Invalid adjustment type')
  }

  // Perform the adjustment in a transaction
  const result = await db.$transaction(async (tx: any) => {
    // Create stock adjustment record
    const stockAdjustment = await tx.stockAdjustment.create({
      data: adjustmentData
    })

    // Update inventory quantity
    const updatedInventoryItem = await tx.inventoryItem.update({
      where: { id: adjustmentData.inventoryItemId },
      data: {
        quantityKg: newQuantity,
        lastRestockDate:
          adjustmentData.adjustmentType === 'INCREASE' ? new Date() : inventoryItem.lastRestockDate
      },
      include: {
        paperType: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    // Check for stock alerts
    if (newQuantity <= Number(inventoryItem.minStockLevel)) {
      await tx.inventoryAlert.create({
        data: {
          inventoryItemId: inventoryItem.id,
          alertType: newQuantity === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
          message: `${newQuantity === 0 ? 'Out of stock' : 'Low stock'}: ${
            inventoryItem.paperType.name
          } (${inventoryItem.size}) - Current: ${newQuantity}kg, Min: ${
            inventoryItem.minStockLevel
          }kg`
        }
      })
    }

    return { stockAdjustment, updatedInventoryItem }
  })

  // Log the adjustment
  await AuditLogger.logAction(
    'STOCK_ADJUSTMENT',
    'INVENTORY_ITEM',
    adjustmentData.inventoryItemId,
    {
      adjustmentType: adjustmentData.adjustmentType,
      quantity: adjustmentQuantity,
      previousQuantity: currentQuantity,
      newQuantity,
      reason: adjustmentData.reason
    },
    user.id,
    request as any
  )

  return response.created(result, 'Stock adjustment completed successfully')
})
