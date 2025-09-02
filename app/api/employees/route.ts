import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import {
  response,
  asyncHandler,
  getPaginationQuery,
  calculatePagination
} from '@/lib/response';
import { requireAuth } from '@/lib/auth';
import { createEmployeeSchema, employeeQuerySchema } from '@/lib/validations';
import { AuditLogger } from '@/lib/audit';

// GET /api/employees
export const GET = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest);
  const url = new URL(request.url);

  const queryParams = {
    page: parseInt(url.searchParams.get('page') || '1'),
    limit: parseInt(url.searchParams.get('limit') || '10'),
    query: url.searchParams.get('query') || undefined,
    department: url.searchParams.get('department') || undefined,
    isActive:
      url.searchParams.get('isActive') === 'true'
        ? true
        : url.searchParams.get('isActive') === 'false'
        ? false
        : undefined
  };

  const { page, limit, query, department, isActive } =
    employeeQuerySchema.parse(queryParams);

  let where: any = {};

  if (query) {
    where.OR = [
      { name: { contains: query, mode: 'insensitive' } },
      { employeeId: { contains: query, mode: 'insensitive' } },
      { email: { contains: query, mode: 'insensitive' } },
      { phone: { contains: query, mode: 'insensitive' } },
      { designation: { contains: query, mode: 'insensitive' } }
    ];
  }

  if (department) {
    where.department = { contains: department, mode: 'insensitive' };
  }

  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  const [employees, total] = await Promise.all([
    db.employee.findMany({
      where,
      ...getPaginationQuery(page, limit),
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            attendanceRecords: true,
            salaryPayments: true
          }
        },
        attendanceRecords: {
          where: {
            date: {
              gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1), // This month
              lt: new Date(
                new Date().getFullYear(),
                new Date().getMonth() + 1,
                1
              )
            }
          },
          select: {
            status: true
          }
        }
      }
    }),
    db.employee.count({ where })
  ]);

  // Calculate attendance stats for current month
  const enrichedEmployees = employees.map((employee: any) => {
    const attendanceThisMonth = employee.attendanceRecords;
    const presentDays = attendanceThisMonth.filter(
      (record: any) => record.status === 'PRESENT'
    ).length;
    const totalWorkingDays = attendanceThisMonth.length;

    return {
      ...employee,
      attendanceRecords: undefined, // Remove from response
      monthlyStats: {
        presentDays,
        totalWorkingDays,
        attendancePercentage:
          totalWorkingDays > 0 ? (presentDays / totalWorkingDays) * 100 : 0
      }
    };
  });

  const pagination = calculatePagination(page, limit, total);

  return response.success(
    enrichedEmployees,
    'Employees retrieved successfully',
    pagination
  );
});

// POST /api/employees
export const POST = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest, ['ADMIN', 'MANAGER']);
  const body = await request.json();
  const employeeData = createEmployeeSchema.parse(body);

  // Check if employee ID already exists
  const existingEmployee = await db.employee.findUnique({
    where: { employeeId: employeeData.employeeId }
  });

  if (existingEmployee) {
    return response.conflict('Employee with this ID already exists');
  }

  // Check if email already exists
  if (employeeData.email) {
    const existingEmailEmployee = await db.employee.findUnique({
      where: { email: employeeData.email }
    });

    if (existingEmailEmployee) {
      return response.conflict('Employee with this email already exists');
    }
  }

  const employee = await db.employee.create({
    data: {
      ...employeeData,
      joinDate: new Date(employeeData.joinDate)
    },
    include: {
      _count: {
        select: {
          attendanceRecords: true,
          salaryPayments: true
        }
      }
    }
  });

  // Log creation
  await AuditLogger.logCreate(
    'EMPLOYEE',
    employee.id,
    employeeData,
    user.id,
    request as any
  );

  return response.created(employee, 'Employee created successfully');
});
