import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { SalesReportGenerator } from '@/lib/reports';

// GET /api/reports/sales
export const GET = async (request: Request) => {
  try {
    const user = await requireAuth(request as NextRequest);
    const url = new URL(request.url);

    const format =
      (url.searchParams.get('format') as 'excel' | 'pdf' | 'csv') || 'excel';
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    const customerId = url.searchParams.get('customerId');

    // Build where clause
    const where: any = {};
    if (startDate) {
      where.saleDate = { gte: new Date(startDate) };
    }
    if (endDate) {
      where.saleDate = { ...where.saleDate, lte: new Date(endDate) };
    }
    if (customerId) {
      where.customerId = customerId;
    }

    // Get sales data
    const sales = await db.sale.findMany({
      where,
      include: {
        customer: {
          select: {
            name: true
          }
        },
        saleItems: {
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
        saleDate: 'desc'
      }
    });

    // Transform data for report
    const reportData = sales.map((sale: any) => ({
      invoiceNumber: sale.invoiceNumber || '',
      customerName: sale.customer.name,
      saleDate: sale.saleDate,
      totalAmount: Number(sale.totalAmount),
      paymentStatus: sale.paymentStatus,
      deliveryStatus: sale.deliveryStatus
    }));

    // Generate report
    const reportStartDate = startDate
      ? new Date(startDate)
      : new Date(new Date().getFullYear(), 0, 1);
    const reportEndDate = endDate ? new Date(endDate) : new Date();

    const reportBuffer = await SalesReportGenerator.generateSalesReport(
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
        'attachment; filename="sales-report.xlsx"'
      );
      const buffer = Buffer.isBuffer(reportBuffer)
        ? reportBuffer
        : Buffer.from(reportBuffer as string);
      return new Response(new Uint8Array(buffer), { headers });
    } else if (format === 'pdf') {
      headers.set('Content-Type', 'application/pdf');
      headers.set(
        'Content-Disposition',
        'attachment; filename="sales-report.pdf"'
      );
      const buffer = Buffer.isBuffer(reportBuffer)
        ? reportBuffer
        : Buffer.from(reportBuffer as string);
      return new Response(new Uint8Array(buffer), { headers });
    } else {
      headers.set('Content-Type', 'text/csv');
      headers.set(
        'Content-Disposition',
        'attachment; filename="sales-report.csv"'
      );
      return new Response(reportBuffer as string, { headers });
    }
  } catch (error) {
    console.error('Sales report generation error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to generate sales report' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
};
