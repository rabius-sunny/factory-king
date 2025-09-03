import { NextRequest } from 'next/server';
import { db } from '../../../../backend/lib/db';
import { response, asyncHandler } from '../../../../backend/lib/response';
import { requireAuth } from '../../../../backend/lib/auth';
import { updateAttendanceSchema } from '../../../../backend/lib/validations';

// GET /api/attendance/[id]
export const GET = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request);

    const attendance = await db.attendanceRecord.findUnique({
      where: { id: params.id },
      include: {
        employee: {
          select: {
            id: true,
            employeeId: true,
            name: true,
            department: true,
            designation: true
          }
        }
      }
    });

    if (!attendance) {
      return response.error('Attendance record not found', 404);
    }

    return response.success({ data: attendance });
  }
);

// PUT /api/attendance/[id]
export const PUT = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request);
    const body = await request.json();

    const validatedData = updateAttendanceSchema.parse(body);

    const existingAttendance = await db.attendanceRecord.findUnique({
      where: { id: params.id }
    });

    if (!existingAttendance) {
      return response.error('Attendance record not found', 404);
    }

    // Calculate work hours if both check-in and check-out are provided
    let workHours = validatedData.workHours;
    let overtime = validatedData.overtime || 0;

    if (validatedData.checkIn && validatedData.checkOut) {
      const checkIn = new Date(validatedData.checkIn);
      const checkOut = new Date(validatedData.checkOut);
      workHours = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);

      if (workHours > 8) {
        overtime = workHours - 8;
      }
    }

    const attendance = await db.attendanceRecord.update({
      where: { id: params.id },
      data: {
        ...validatedData,
        workHours,
        overtime
      },
      include: {
        employee: {
          select: {
            id: true,
            employeeId: true,
            name: true,
            department: true
          }
        }
      }
    });

    return response.success(
      { data: attendance },
      'Attendance record updated successfully'
    );
  }
);

// DELETE /api/attendance/[id]
export const DELETE = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request);

    const existingAttendance = await db.attendanceRecord.findUnique({
      where: { id: params.id }
    });

    if (!existingAttendance) {
      return response.error('Attendance record not found', 404);
    }

    await db.attendanceRecord.delete({
      where: { id: params.id }
    });

    return response.success(null, 'Attendance record deleted successfully');
  }
);
