import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { response, asyncHandler } from '@/lib/response';
import { auth, login } from '@/lib/auth';
import { loginSchema, createUserSchema } from '@/lib/validations';
import { AuditLogger } from '@/lib/audit';

// POST /api/auth/login
export const POST = asyncHandler(async (request: Request) => {
  const body = await request.json();
  const { email, password } = loginSchema.parse(body);

  const result = await login(email, password);

  // Log successful login
  await AuditLogger.logAction(
    'LOGIN',
    'AUTH',
    result.user.id,
    { email },
    result.user.id,
    request as any
  );

  return response.success(
    {
      token: result.token,
      user: result.user
    },
    'Login successful'
  );
});
