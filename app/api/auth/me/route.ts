import { NextRequest } from 'next/server'
import { requireAuth } from '../../../../backend/lib/auth'
import { asyncHandler, response } from '../../../../backend/lib/response'

// GET /api/auth/me
export const GET = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest)

  return response.success(user, 'User profile retrieved')
})
