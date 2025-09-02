import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import {
  response,
  asyncHandler,
  getPaginationQuery,
  calculatePagination
} from '@/lib/response';
import { requireAuth } from '@/lib/auth';
import {
  createPaperTypeSchema,
  updatePaperTypeSchema,
  paginationSchema,
  searchSchema
} from '@/lib/validations';
import { AuditLogger } from '@/lib/audit';

// GET /api/paper-types
export const GET = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest);
  const url = new URL(request.url);

  const queryParams = {
    page: parseInt(url.searchParams.get('page') || '1'),
    limit: parseInt(url.searchParams.get('limit') || '10'),
    query: url.searchParams.get('query') || undefined
  };

  const { page, limit, query } = paginationSchema
    .merge(searchSchema)
    .parse(queryParams);

  const where = query
    ? {
        OR: [
          { name: { contains: query, mode: 'insensitive' as const } },
          { description: { contains: query, mode: 'insensitive' as const } }
        ]
      }
    : {};

  const [paperTypes, total] = await Promise.all([
    db.paperType.findMany({
      where,
      ...getPaginationQuery(page, limit),
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            inventoryItems: true
          }
        }
      }
    }),
    db.paperType.count({ where })
  ]);

  const pagination = calculatePagination(page, limit, total);

  return response.success(
    paperTypes,
    'Paper types retrieved successfully',
    pagination
  );
});

// POST /api/paper-types
export const POST = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest, ['ADMIN', 'MANAGER']);
  const body = await request.json();
  const paperTypeData = createPaperTypeSchema.parse(body);

  const paperType = await db.paperType.create({
    data: paperTypeData,
    include: {
      _count: {
        select: {
          inventoryItems: true
        }
      }
    }
  });

  // Log creation
  await AuditLogger.logCreate(
    'PAPER_TYPE',
    paperType.id,
    paperTypeData,
    user.id,
    request as any
  );

  return response.created(paperType, 'Paper type created successfully');
});
