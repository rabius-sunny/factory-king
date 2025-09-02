import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import {
  response,
  asyncHandler,
  getPaginationQuery,
  calculatePagination
} from '@/lib/response';
import { requireAuth } from '@/lib/auth';
import { createSaleSchema, saleQuerySchema } from '@/lib/validations';
import { AuditLogger } from '@/lib/audit';

// GET /api/sales
export const GET = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest);
  const url = new URL(request.url);

  const queryParams = {
    page: parseInt(url.searchParams.get('page') || '1'),
    limit: parseInt(url.searchParams.get('limit') || '10'),
    query: url.searchParams.get('query') || undefined,
    startDate: url.searchParams.get('startDate') || undefined,
    endDate: url.searchParams.get('endDate') || undefined,
    customerId: url.searchParams.get('customerId') || undefined,
    paymentStatus: url.searchParams.get('paymentStatus') || undefined,
    deliveryStatus: url.searchParams.get('deliveryStatus') || undefined
  };

  const {
    page,
    limit,
    query,
    startDate,
    endDate,
    customerId,
    paymentStatus,
    deliveryStatus
  } = saleQuerySchema.parse(queryParams);

  let where: any = {};

  if (query) {
    where.OR = [
      { invoiceNumber: { contains: query, mode: 'insensitive' } },
      { customer: { name: { contains: query, mode: 'insensitive' } } },
      { challanNumber: { contains: query, mode: 'insensitive' } },
      { notes: { contains: query, mode: 'insensitive' } }
    ];
  }

  if (startDate && endDate) {
    where.saleDate = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    };
  }

  if (customerId) {
    where.customerId = customerId;
  }

  if (paymentStatus) {
    where.paymentStatus = paymentStatus;
  }

  if (deliveryStatus) {
    where.deliveryStatus = deliveryStatus;
  }

  const [sales, total] = await Promise.all([
    db.sale.findMany({
      where,
      ...getPaginationQuery(page, limit),
      orderBy: { saleDate: 'desc' },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            contactPerson: true,
            phone: true,
            email: true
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
        },
        _count: {
          select: {
            saleItems: true
          }
        }
      }
    }),
    db.sale.count({ where })
  ]);

  const pagination = calculatePagination(page, limit, total);

  return response.success(sales, 'Sales retrieved successfully', pagination);
});

// POST /api/sales
export const POST = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest, ['ADMIN', 'MANAGER']);
  const body = await request.json();
  const saleData = createSaleSchema.parse(body);

  // Generate invoice number if not provided
  let invoiceNumber = `INV-${Date.now()}`;

  // Verify customer exists
  const customer = await db.customer.findUnique({
    where: { id: saleData.customerId }
  });

  if (!customer) {
    return response.notFound('Customer not found');
  }

  // Verify inventory availability for all items
  for (const item of saleData.items) {
    const inventoryItem = await db.inventoryItem.findFirst({
      where: {
        paperTypeId: item.paperTypeId,
        size: item.size
      }
    });

    if (!inventoryItem) {
      return response.error(
        `Inventory item not found for paper type ${item.paperTypeId} and size ${item.size}`,
        400
      );
    }

    if (Number(inventoryItem.quantityKg) < Number(item.quantityKg)) {
      return response.error(
        `Insufficient stock for ${item.paperTypeId} (${item.size}). Available: ${inventoryItem.quantityKg}kg, Required: ${item.quantityKg}kg`,
        400
      );
    }
  }

  // Calculate total amount
  const totalAmount =
    saleData.items.reduce(
      (sum, item) => sum + Number(item.quantityKg) * Number(item.unitPrice),
      0
    ) +
    Number(saleData.taxAmount || 0) -
    Number(saleData.discountAmount || 0);

  // Create sale with items and update inventory in transaction
  const result = await db.$transaction(async (tx: any) => {
    // Create sale
    const sale = await tx.sale.create({
      data: {
        customerId: saleData.customerId,
        invoiceNumber,
        saleDate: new Date(saleData.saleDate),
        totalAmount,
        taxAmount: saleData.taxAmount || 0,
        discountAmount: saleData.discountAmount || 0,
        paymentMethod: saleData.paymentMethod,
        deliveryDate: saleData.deliveryDate
          ? new Date(saleData.deliveryDate)
          : null,
        challanNumber: saleData.challanNumber,
        notes: saleData.notes
      }
    });

    // Create sale items
    const saleItems = await Promise.all(
      saleData.items.map((item) =>
        tx.saleItem.create({
          data: {
            saleId: sale.id,
            paperTypeId: item.paperTypeId,
            size: item.size,
            quantityKg: item.quantityKg,
            unitPrice: item.unitPrice,
            totalPrice: Number(item.quantityKg) * Number(item.unitPrice)
          }
        })
      )
    );

    // Update inventory for each item
    for (const item of saleData.items) {
      const inventoryItem = await tx.inventoryItem.findFirst({
        where: {
          paperTypeId: item.paperTypeId,
          size: item.size
        }
      });

      if (inventoryItem) {
        const newQuantity =
          Number(inventoryItem.quantityKg) - Number(item.quantityKg);
        await tx.inventoryItem.update({
          where: { id: inventoryItem.id },
          data: {
            quantityKg: Math.max(0, newQuantity)
          }
        });

        // Create stock adjustment record
        await tx.stockAdjustment.create({
          data: {
            inventoryItemId: inventoryItem.id,
            adjustmentType: 'DECREASE',
            quantityKg: item.quantityKg,
            reason: `Sale - Invoice ${invoiceNumber}`,
            notes: `Automatic stock deduction for sale`,
            adjustedBy: user.name || user.email
          }
        });

        // Check for low stock alert
        if (newQuantity <= Number(inventoryItem.minStockLevel)) {
          await tx.inventoryAlert.create({
            data: {
              inventoryItemId: inventoryItem.id,
              alertType: newQuantity === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
              message: `${
                newQuantity === 0 ? 'Out of stock' : 'Low stock'
              } after sale: ${inventoryItem.paperType?.name || 'Unknown'} (${
                inventoryItem.size
              }) - Current: ${newQuantity}kg, Min: ${
                inventoryItem.minStockLevel
              }kg`
            }
          });
        }
      }
    }

    return { sale, saleItems };
  });

  // Log creation
  await AuditLogger.logCreate(
    'SALE',
    result.sale.id,
    { ...saleData, totalAmount, invoiceNumber },
    user.id,
    request as any
  );

  return response.created(result.sale, 'Sale created successfully');
});
