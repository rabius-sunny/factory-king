import { AuditLogger } from '../../../../backend/lib/audit'
import { auth } from '../../../../backend/lib/auth'
import { db } from '../../../../backend/lib/db'
import { asyncHandler, response } from '../../../../backend/lib/response'
import { createUserSchema } from '../../../../backend/lib/validations'

// POST /api/auth/register
export const POST = asyncHandler(async (request: Request) => {
  const body = await request.json()
  const userData = createUserSchema.parse(body)

  // Check if user already exists
  const existingUser = await db.user.findUnique({
    where: { email: userData.email }
  })

  if (existingUser) {
    return response.conflict('User with this email already exists')
  }

  // Hash password
  const hashedPassword = await auth.hashPassword(userData.password)

  // Create user
  const user = await db.user.create({
    data: {
      ...userData,
      password: hashedPassword
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      createdAt: true
    }
  })

  // Log user creation
  await AuditLogger.logCreate(
    'USER',
    user.id,
    { email: user.email, name: user.name, role: user.role },
    undefined,
    request as any
  )

  return response.created(user, 'User registered successfully')
})
