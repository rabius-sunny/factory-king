import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { AttendanceReportGenerator } from '@/lib/reports';

// GET /api/reports/attendance
export const GET = async (request: Request) => {
  try {
    const user = await requireAuth(request as NextRequest);
    const url = new URL(request.url);

    const format =
      (url.searchParams.get('format') as 'excel' | 'pdf' | 'csv') || 'excel';
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    const employeeId = url.searchParams.get('employeeId');

    // Build where clause
    const where: any = {};
    if (startDate) {
      where.date = { gte: new Date(startDate) };
    }
    if (endDate) {
      where.date = { ...where.date, lte: new Date(endDate) };
    }
    if (employeeId) {
      where.employeeId = employeeId;
    }

    // Get attendance data
    const attendance = await db.attendanceRecord.findMany({
      where,
      include: {
        employee: {
          select: {
            name: true,
            employeeId: true,
            department: true
          }
        }
      },
      orderBy: [{ date: 'desc' }, { employee: { name: 'asc' } }]
    });

    // Transform data for report
    const reportData = attendance.map((record: any) => ({
      employeeName: record.employee.name,
      employeeId: record.employee.employeeId,
      date: record.date,
      status: record.status,
      workHours: record.hoursWorked || 0,
      overtime: record.overtimeHours || 0
    }));

    // Generate report
    const reportStartDate = startDate
      ? new Date(startDate)
      : new Date(new Date().getFullYear(), 0, 1);
    const reportEndDate = endDate ? new Date(endDate) : new Date();

    const reportBuffer =
      await AttendanceReportGenerator.generateAttendanceReport(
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
        'attachment; filename="attendance-report.xlsx"'
      );
      const buffer = Buffer.isBuffer(reportBuffer)
        ? reportBuffer
        : Buffer.from(reportBuffer as string);
      return new Response(new Uint8Array(buffer), { headers });
    } else if (format === 'pdf') {
      headers.set('Content-Type', 'application/pdf');
      headers.set(
        'Content-Disposition',
        'attachment; filename="attendance-report.pdf"'
      );
      const buffer = Buffer.isBuffer(reportBuffer)
        ? reportBuffer
        : Buffer.from(reportBuffer as string);
      return new Response(new Uint8Array(buffer), { headers });
    } else {
      headers.set('Content-Type', 'text/csv');
      headers.set(
        'Content-Disposition',
        'attachment; filename="attendance-report.csv"'
      );
      return new Response(reportBuffer as string, { headers });
    }
  } catch (error) {
    console.error('Attendance report generation error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to generate attendance report' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
};
