import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AuthError } from './auth';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const response = {
  success<T>(
    data: T,
    message?: string,
    pagination?: PaginationMeta
  ): NextResponse<ApiResponse<T>> {
    return NextResponse.json({
      success: true,
      data,
      message,
      pagination
    });
  },

  error(
    message: string,
    statusCode: number = 500,
    code?: string
  ): NextResponse<ApiResponse> {
    return NextResponse.json(
      {
        success: false,
        error: message,
        code
      },
      { status: statusCode }
    );
  },

  created<T>(
    data: T,
    message: string = 'Resource created successfully'
  ): NextResponse<ApiResponse<T>> {
    return NextResponse.json(
      {
        success: true,
        data,
        message
      },
      { status: 201 }
    );
  },

  updated<T>(
    data: T,
    message: string = 'Resource updated successfully'
  ): NextResponse<ApiResponse<T>> {
    return NextResponse.json({
      success: true,
      data,
      message
    });
  },

  deleted(
    message: string = 'Resource deleted successfully'
  ): NextResponse<ApiResponse> {
    return NextResponse.json({
      success: true,
      message
    });
  },

  notFound(message: string = 'Resource not found'): NextResponse<ApiResponse> {
    return NextResponse.json(
      {
        success: false,
        error: message
      },
      { status: 404 }
    );
  },

  unauthorized(message: string = 'Unauthorized'): NextResponse<ApiResponse> {
    return NextResponse.json(
      {
        success: false,
        error: message
      },
      { status: 401 }
    );
  },

  forbidden(message: string = 'Forbidden'): NextResponse<ApiResponse> {
    return NextResponse.json(
      {
        success: false,
        error: message
      },
      { status: 403 }
    );
  },

  validationError(
    message: string = 'Validation failed',
    errors?: any
  ): NextResponse<ApiResponse> {
    return NextResponse.json(
      {
        success: false,
        error: message,
        validation: errors
      },
      { status: 422 }
    );
  },

  conflict(
    message: string = 'Resource already exists'
  ): NextResponse<ApiResponse> {
    return NextResponse.json(
      {
        success: false,
        error: message
      },
      { status: 409 }
    );
  },

  badRequest(message: string = 'Bad request'): NextResponse<ApiResponse> {
    return NextResponse.json(
      {
        success: false,
        error: message
      },
      { status: 400 }
    );
  }
};

// Error handler for API routes
export function handleApiError(error: unknown): NextResponse<ApiResponse> {
  console.error('API Error:', error);

  if (error instanceof AuthError) {
    return response.error(error.message, error.statusCode);
  }

  if (error instanceof ApiError) {
    return response.error(error.message, error.statusCode, error.code);
  }

  if (error instanceof ZodError) {
    const validationErrors = error.issues.map((err) => ({
      field: err.path.join('.'),
      message: err.message
    }));
    return response.validationError('Validation failed', validationErrors);
  }

  // Handle Prisma errors
  if (error && typeof error === 'object' && 'code' in error) {
    const prismaError = error as any;
    switch (prismaError.code) {
      case 'P2002':
        return response.conflict(
          'A record with this information already exists'
        );
      case 'P2025':
        return response.notFound('Record not found');
      case 'P2003':
        return response.error('Foreign key constraint violation', 400);
      case 'P2014':
        return response.error('Required relation is missing', 400);
      default:
        return response.error('Database operation failed', 400);
    }
  }

  return response.error('Internal server error');
}

// Async handler wrapper for API routes
export function asyncHandler(
  handler: (request: NextRequest, context?: any) => Promise<NextResponse>
) {
  return async (request: NextRequest, context?: any) => {
    try {
      return await handler(request, context);
    } catch (error) {
      return handleApiError(error);
    }
  };
}

// Pagination helper
export function calculatePagination(
  page: number,
  limit: number,
  total: number
): PaginationMeta {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages
  };
}

// Generate pagination query for Prisma
export function getPaginationQuery(page: number, limit: number) {
  const skip = (page - 1) * limit;
  return {
    skip,
    take: limit
  };
}
