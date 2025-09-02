import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { PurchaseReportGenerator } from '@/lib/reports';

// GET /api/reports/purchases
export const GET = async (request: Request) => {
  try {
    const user = await requireAuth(request as NextRequest);
    const url = new URL(request.url);

    const format =
      (url.searchParams.get('format') as 'excel' | 'pdf' | 'csv') || 'excel';
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    const vendorId = url.searchParams.get('vendorId');

    // Build where clause
    const where: any = {};
    if (startDate) {
      where.purchaseDate = { gte: new Date(startDate) };
    }
    if (endDate) {
      where.purchaseDate = { ...where.purchaseDate, lte: new Date(endDate) };
    }
    if (vendorId) {
      where.vendorId = vendorId;
    }

    // Get purchase data
    const purchases = await db.purchase.findMany({
      where,
      include: {
        vendor: {
          select: {
            name: true
          }
        },
        purchaseItems: {
          include: {
            paperType: {
              select: {
                name: true
              }
            }
          }
        }
      },
      orderBy: {
        purchaseDate: 'desc'
      }
    });

    // Transform data for report
    const reportData = purchases.map((purchase: any) => ({
      invoiceNumber: purchase.invoiceNumber || '',
      vendorName: purchase.vendor.name,
      purchaseDate: purchase.purchaseDate,
      totalAmount: Number(purchase.totalAmount),
      paymentStatus: purchase.paymentStatus
    }));

    // Generate report
    const reportStartDate = startDate
      ? new Date(startDate)
      : new Date(new Date().getFullYear(), 0, 1);
    const reportEndDate = endDate ? new Date(endDate) : new Date();

    const reportBuffer = await PurchaseReportGenerator.generatePurchaseReport(
      reportData,
      reportStartDate,
      reportEndDate,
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
        'attachment; filename="purchase-report.xlsx"'
      );
      const buffer = Buffer.isBuffer(reportBuffer)
        ? reportBuffer
        : Buffer.from(reportBuffer as string);
      return new Response(new Uint8Array(buffer), { headers });
    } else if (format === 'pdf') {
      headers.set('Content-Type', 'application/pdf');
      headers.set(
        'Content-Disposition',
        'attachment; filename="purchase-report.pdf"'
      );
      const buffer = Buffer.isBuffer(reportBuffer)
        ? reportBuffer
        : Buffer.from(reportBuffer as string);
      return new Response(new Uint8Array(buffer), { headers });
    } else {
      headers.set('Content-Type', 'text/csv');
      headers.set(
        'Content-Disposition',
        'attachment; filename="purchase-report.csv"'
      );
      return new Response(reportBuffer as string, { headers });
    }
  } catch (error) {
    console.error('Purchase report generation error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to generate purchase report' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
};
