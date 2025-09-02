import { db } from './db';
import { NextRequest } from 'next/server';

export interface AuditLogData {
  userId?: string;
  action: string;
  entity: string;
  entityId: string;
  oldData?: any;
  newData?: any;
  ipAddress?: string;
  userAgent?: string;
}

export class AuditLogger {
  static async log(data: AuditLogData): Promise<void> {
    try {
      await db.auditLog.create({
        data: {
          userId: data.userId,
          action: data.action,
          entity: data.entity,
          entityId: data.entityId,
          oldData: data.oldData ? JSON.stringify(data.oldData) : undefined,
          newData: data.newData ? JSON.stringify(data.newData) : undefined,
          ipAddress: data.ipAddress,
          userAgent: data.userAgent
        }
      });
    } catch (error) {
      console.error('Failed to log audit entry:', error);
      // Don't throw error to avoid breaking the main operation
    }
  }

  static async logCreate(
    entity: string,
    entityId: string,
    newData: any,
    userId?: string,
    request?: NextRequest
  ): Promise<void> {
    const { ipAddress, userAgent } = this.extractRequestInfo(request);
    await this.log({
      userId,
      action: 'CREATE',
      entity,
      entityId,
      newData,
      ipAddress,
      userAgent
    });
  }

  static async logUpdate(
    entity: string,
    entityId: string,
    oldData: any,
    newData: any,
    userId?: string,
    request?: NextRequest
  ): Promise<void> {
    const { ipAddress, userAgent } = this.extractRequestInfo(request);
    await this.log({
      userId,
      action: 'UPDATE',
      entity,
      entityId,
      oldData,
      newData,
      ipAddress,
      userAgent
    });
  }

  static async logDelete(
    entity: string,
    entityId: string,
    oldData: any,
    userId?: string,
    request?: NextRequest
  ): Promise<void> {
    const { ipAddress, userAgent } = this.extractRequestInfo(request);
    await this.log({
      userId,
      action: 'DELETE',
      entity,
      entityId,
      oldData,
      ipAddress,
      userAgent
    });
  }

  static async logAction(
    action: string,
    entity: string,
    entityId: string,
    data?: any,
    userId?: string,
    request?: NextRequest
  ): Promise<void> {
    const { ipAddress, userAgent } = this.extractRequestInfo(request);
    await this.log({
      userId,
      action,
      entity,
      entityId,
      newData: data,
      ipAddress,
      userAgent
    });
  }

  private static extractRequestInfo(request?: NextRequest): {
    ipAddress?: string;
    userAgent?: string;
  } {
    if (!request) {
      return {};
    }

    const ipAddress =
      request.headers.get('x-forwarded-for')?.split(',')[0] ||
      request.headers.get('x-real-ip') ||
      'unknown';

    const userAgent = request.headers.get('user-agent') || 'unknown';

    return { ipAddress, userAgent };
  }

  // Get audit logs for a specific entity
  static async getEntityLogs(
    entity: string,
    entityId: string,
    limit: number = 50
  ) {
    return db.auditLog.findMany({
      where: {
        entity,
        entityId
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    });
  }

  // Get recent audit logs
  static async getRecentLogs(limit: number = 100) {
    return db.auditLog.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    });
  }

  // Get audit logs by user
  static async getUserLogs(userId: string, limit: number = 50) {
    return db.auditLog.findMany({
      where: {
        userId
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    });
  }

  // Get audit logs by date range
  static async getLogsByDateRange(
    startDate: Date,
    endDate: Date,
    entity?: string,
    action?: string
  ) {
    return db.auditLog.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate
        },
        ...(entity && { entity }),
        ...(action && { action })
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
  }
}

// Middleware wrapper for automatic audit logging
export function withAudit<T extends (...args: any[]) => Promise<any>>(
  entity: string,
  action: string,
  handler: T
): T {
  return (async (...args: any[]) => {
    const result = await handler(...args);

    // Extract common parameters (this might need adjustment based on your specific needs)
    const [request, entityId, data, userId] = args;

    if (entityId && request instanceof Request) {
      await AuditLogger.logAction(
        action,
        entity,
        entityId,
        data,
        userId,
        request as NextRequest
      );
    }

    return result;
  }) as T;
}
