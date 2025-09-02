import { NextRequest } from 'next/server';
import { response, asyncHandler } from '@/lib/response';
import { requireAuth } from '@/lib/auth';

// GET /api/auth/me
export const GET = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest);

  return response.success(user, 'User profile retrieved');
});
