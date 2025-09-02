import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { InventoryReportGenerator } from '@/lib/reports';

// GET /api/reports/inventory
export const GET = async (request: Request) => {
  try {
    const user = await requireAuth(request as NextRequest);
    const url = new URL(request.url);

    const format =
      (url.searchParams.get('format') as 'excel' | 'pdf' | 'csv') || 'excel';
    const lowStockOnly = url.searchParams.get('lowStockOnly') === 'true';

    // Get inventory data
    let inventoryItems;

    if (lowStockOnly) {
      // For low stock, we need to filter where quantityKg <= minStockLevel
      // Since Prisma doesn't support field-to-field comparison directly,
      // we'll fetch all items and filter in memory for this report
      const allItems = await db.inventoryItem.findMany({
        include: {
          paperType: {
            select: {
              name: true
            }
          }
        },
        orderBy: {
          quantityKg: 'asc'
        }
      });

      inventoryItems = allItems.filter(
        (item: any) => Number(item.quantityKg) <= Number(item.minStockLevel)
      );
    } else {
      inventoryItems = await db.inventoryItem.findMany({
        include: {
          paperType: {
            select: {
              name: true
            }
          }
        },
        orderBy: {
          quantityKg: 'asc'
        }
      });
    }

    // Transform data for report
    const reportData = inventoryItems.map((item: any) => ({
      paperType: item.paperType.name,
      size: item.size,
      currentStock: Number(item.quantityKg),
      minStockLevel: Number(item.minStockLevel),
      unitCost: Number(item.unitCostPrice),
      totalValue: Number(item.quantityKg) * Number(item.unitCostPrice),
      location: item.location || 'N/A'
    }));

    // Generate report
    const reportBuffer = await InventoryReportGenerator.generateInventoryReport(
      reportData,
      format
    );

    // Set appropriate headers
    const headers = new Headers();
    if (format === 'excel') {
      headers.set(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      headers.set(
        'Content-Disposition',
        'attachment; filename="inventory-report.xlsx"'
      );
      const buffer = Buffer.isBuffer(reportBuffer)
        ? reportBuffer
        : Buffer.from(reportBuffer as string);
      return new Response(new Uint8Array(buffer), { headers });
    } else if (format === 'pdf') {
      headers.set('Content-Type', 'application/pdf');
      headers.set(
        'Content-Disposition',
        'attachment; filename="inventory-report.pdf"'
      );
      const buffer = Buffer.isBuffer(reportBuffer)
        ? reportBuffer
        : Buffer.from(reportBuffer as string);
      return new Response(new Uint8Array(buffer), { headers });
    } else {
      headers.set('Content-Type', 'text/csv');
      headers.set(
        'Content-Disposition',
        'attachment; filename="inventory-report.csv"'
      );
      return new Response(reportBuffer as string, { headers });
    }
  } catch (error) {
    console.error('Report generation error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to generate report' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
};
