import { requireAuth } from '@/backend/lib/auth'
import { asyncHandler, response } from '@/backend/lib/response'
import { NextRequest } from 'next/server'

// GET /api/auth/me
export const GET = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest)

  return response.success(user, 'User profile retrieved')
})
