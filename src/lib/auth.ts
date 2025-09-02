import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';
import { db } from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

export class AuthError extends Error {
  constructor(message: string, public statusCode: number = 401) {
    super(message);
    this.name = 'AuthError';
  }
}

export const auth = {
  // Hash password
  async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  },

  // Verify password
  async verifyPassword(
    password: string,
    hashedPassword: string
  ): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  },

  // Generate JWT token
  generateToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    } as jwt.SignOptions);
  },

  // Verify JWT token
  verifyToken(token: string): JWTPayload {
    try {
      return jwt.verify(token, JWT_SECRET) as JWTPayload;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new AuthError('Invalid token');
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new AuthError('Token expired');
      }
      throw new AuthError('Token verification failed');
    }
  },

  // Extract token from request
  extractToken(request: NextRequest): string | null {
    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    return null;
  },

  // Get current user from request
  async getCurrentUser(request: NextRequest) {
    const token = this.extractToken(request);
    if (!token) {
      throw new AuthError('No token provided');
    }

    const payload = this.verifyToken(token);
    const user = await db.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true
      }
    });

    if (!user) {
      throw new AuthError('User not found');
    }

    if (!user.isActive) {
      throw new AuthError('User account is inactive');
    }

    return user;
  },

  // Check if user has required role
  hasRole(userRole: string, requiredRole: string | string[]): boolean {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    return roles.includes(userRole);
  },

  // Check if user has admin role
  isAdmin(userRole: string): boolean {
    return userRole === 'ADMIN';
  },

  // Check if user has manager or admin role
  isManagerOrAdmin(userRole: string): boolean {
    return ['ADMIN', 'MANAGER'].includes(userRole);
  }
};

// Middleware function for protecting routes
export async function requireAuth(
  request: NextRequest,
  requiredRole?: string | string[]
) {
  try {
    const user = await auth.getCurrentUser(request);

    if (requiredRole && !auth.hasRole(user.role, requiredRole)) {
      throw new AuthError('Insufficient permissions', 403);
    }

    return user;
  } catch (error) {
    if (error instanceof AuthError) {
      throw error;
    }
    throw new AuthError('Authentication failed');
  }
}

// Login function
export async function login(email: string, password: string) {
  const user = await db.user.findUnique({
    where: { email }
  });

  if (!user) {
    throw new AuthError('Invalid credentials');
  }

  if (!user.isActive) {
    throw new AuthError('User account is inactive');
  }

  const isPasswordValid = await auth.verifyPassword(password, user.password);
  if (!isPasswordValid) {
    throw new AuthError('Invalid credentials');
  }

  const token = auth.generateToken({
    userId: user.id,
    email: user.email,
    role: user.role
  });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    }
  };
}
