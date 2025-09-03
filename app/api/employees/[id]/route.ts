import { NextRequest } from 'next/server'
import { requireAuth } from '../../../../backend/lib/auth'
import { db } from '../../../../backend/lib/db'
import { asyncHandler, response } from '../../../../backend/lib/response'
import { updateEmployeeSchema } from '../../../../backend/lib/validations'

// GET /api/employees/[id]
export const GET = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request as NextRequest)

    const employee = await db.employee.findUnique({
      where: { id: params.id },
      include: {
        attendanceRecords: {
          select: {
            id: true,
            date: true,
            status: true,
            checkIn: true,
            checkOut: true,
            workHours: true,
            overtime: true
          },
          orderBy: { date: 'desc' },
          take: 30 // Last 30 attendance records
        }
      }
    })

    if (!employee) {
      return response.notFound('Employee not found')
    }

    return response.success(employee)
  }
)

// PUT /api/employees/[id]
export const PUT = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request as NextRequest)
    const body = await request.json()

    const validatedData = updateEmployeeSchema.parse(body)

    const existingEmployee = await db.employee.findUnique({
      where: { id: params.id }
    })

    if (!existingEmployee) {
      return response.notFound('Employee not found')
    }

    const employee = await db.employee.update({
      where: { id: params.id },
      data: validatedData
    })

    return response.updated(employee, 'Employee updated successfully')
  }
)

// DELETE /api/employees/[id]
export const DELETE = asyncHandler(
  async (request: NextRequest, { params }: { params: { id: string } }) => {
    const user = await requireAuth(request)

    const existingEmployee = await db.employee.findUnique({
      where: { id: params.id },
      include: {
        attendanceRecords: { take: 1 }
      }
    })

    if (!existingEmployee) {
      return response.notFound('Employee not found')
    }

    // Check if employee has attendance records
    if (existingEmployee.attendanceRecords.length > 0) {
      return response.badRequest(
        'Cannot delete employee with attendance records. Set as inactive instead.'
      )
    }

    await db.employee.delete({
      where: { id: params.id }
    })

    return response.deleted('Employee deleted successfully')
  }
)
