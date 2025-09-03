import { NextRequest } from 'next/server';
import { db } from '../../../backend/lib/db';
import {
  response,
  asyncHandler,
  getPaginationQuery,
  calculatePagination
} from '../../../backend/lib/response';
import { requireAuth } from '../../../backend/lib/auth';
import {
  createAttendanceSchema,
  attendanceQuerySchema
} from '../../../backend/lib/validations';
import { AuditLogger } from '../../../backend/lib/audit';

// GET /api/attendance
export const GET = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest);
  const url = new URL(request.url);

  const queryParams = {
    page: parseInt(url.searchParams.get('page') || '1'),
    limit: parseInt(url.searchParams.get('limit') || '10'),
    startDate: url.searchParams.get('startDate') || undefined,
    endDate: url.searchParams.get('endDate') || undefined,
    employeeId: url.searchParams.get('employeeId') || undefined,
    status: url.searchParams.get('status') || undefined
  };

  const { page, limit, startDate, endDate, employeeId, status } =
    attendanceQuerySchema.parse(queryParams);

  let where: any = {};

  if (startDate && endDate) {
    where.date = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    };
  }

  if (employeeId) {
    where.employeeId = employeeId;
  }

  if (status) {
    where.status = status;
  }

  const [attendanceRecords, total] = await Promise.all([
    db.attendanceRecord.findMany({
      where,
      ...getPaginationQuery(page, limit),
      orderBy: { date: 'desc' },
      include: {
        employee: {
          select: {
            id: true,
            employeeId: true,
            name: true,
            designation: true,
            department: true
          }
        }
      }
    }),
    db.attendanceRecord.count({ where })
  ]);

  const pagination = calculatePagination(page, limit, total);

  return response.success(
    attendanceRecords,
    'Attendance records retrieved successfully',
    pagination
  );
});

// POST /api/attendance
export const POST = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest, ['ADMIN', 'MANAGER']);
  const body = await request.json();
  const attendanceData = createAttendanceSchema.parse(body);

  // Verify employee exists
  const employee = await db.employee.findUnique({
    where: { id: attendanceData.employeeId }
  });

  if (!employee) {
    return response.notFound('Employee not found');
  }

  // Check if attendance record already exists for this date
  const existingRecord = await db.attendanceRecord.findUnique({
    where: {
      employeeId_date: {
        employeeId: attendanceData.employeeId,
        date: new Date(attendanceData.date)
      }
    }
  });

  if (existingRecord) {
    return response.conflict('Attendance record already exists for this date');
  }

  // Calculate work hours if check-in and check-out are provided
  let workHours = attendanceData.workHours;
  let overtime = attendanceData.overtime || 0;

  if (attendanceData.checkIn && attendanceData.checkOut) {
    const checkInTime = new Date(attendanceData.checkIn);
    const checkOutTime = new Date(attendanceData.checkOut);
    const totalHours =
      (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);

    workHours = Math.max(0, totalHours);

    // Calculate overtime (assuming 8 hours standard work day)
    if (totalHours > 8) {
      overtime = totalHours - 8;
    }
  }

  const attendanceRecord = await db.attendanceRecord.create({
    data: {
      ...attendanceData,
      date: new Date(attendanceData.date),
      checkIn: attendanceData.checkIn ? new Date(attendanceData.checkIn) : null,
      checkOut: attendanceData.checkOut
        ? new Date(attendanceData.checkOut)
        : null,
      workHours,
      overtime
    },
    include: {
      employee: {
        select: {
          id: true,
          employeeId: true,
          name: true,
          designation: true,
          department: true
        }
      }
    }
  });

  // Log creation
  await AuditLogger.logCreate(
    'ATTENDANCE_RECORD',
    attendanceRecord.id,
    attendanceData,
    user.id,
    request as any
  );

  return response.created(
    attendanceRecord,
    'Attendance record created successfully'
  );
});

// POST /api/attendance/bulk
export const PATCH = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest, ['ADMIN', 'MANAGER']);
  const body = await request.json();
  const { date, employeeAttendance } = body;

  if (!date || !Array.isArray(employeeAttendance)) {
    return response.error('Invalid request format', 400);
  }

  const attendanceDate = new Date(date);
  const results: any[] = [];

  // Process attendance in transaction
  const result = await db.$transaction(async (tx: any) => {
    for (const attendance of employeeAttendance) {
      const { employeeId, status, checkIn, checkOut, notes } = attendance;

      // Check if record exists
      const existing = await tx.attendanceRecord.findUnique({
        where: {
          employeeId_date: {
            employeeId,
            date: attendanceDate
          }
        }
      });

      if (existing) {
        // Update existing record
        const updated = await tx.attendanceRecord.update({
          where: { id: existing.id },
          data: {
            status,
            checkIn: checkIn ? new Date(checkIn) : null,
            checkOut: checkOut ? new Date(checkOut) : null,
            notes
          }
        });
        results.push(updated);
      } else {
        // Create new record
        const created = await tx.attendanceRecord.create({
          data: {
            employeeId,
            date: attendanceDate,
            status,
            checkIn: checkIn ? new Date(checkIn) : null,
            checkOut: checkOut ? new Date(checkOut) : null,
            notes
          }
        });
        results.push(created);
      }
    }

    return results;
  });

  // Log bulk attendance
  await AuditLogger.logAction(
    'BULK_ATTENDANCE_UPDATE',
    'ATTENDANCE',
    date,
    { date, recordsProcessed: result.length },
    user.id,
    request as any
  );

  return response.success(
    result,
    `Bulk attendance processed successfully (${result.length} records)`
  );
});
