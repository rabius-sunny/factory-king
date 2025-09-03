import { AuditLogger } from '../../../../backend/lib/audit'
import { login } from '../../../../backend/lib/auth'
import { asyncHandler, response } from '../../../../backend/lib/response'
import { loginSchema } from '../../../../backend/lib/validations'

// POST /api/auth/login
export const POST = asyncHandler(async (request: Request) => {
  const body = await request.json()
  const { email, password } = loginSchema.parse(body)

  const result = await login(email, password)

  // Log successful login
  await AuditLogger.logAction(
    'LOGIN',
    'AUTH',
    result.user.id,
    { email },
    result.user.id,
    request as any
  )

  return response.success(
    {
      token: result.token,
      user: result.user
    },
    'Login successful'
  )
})
