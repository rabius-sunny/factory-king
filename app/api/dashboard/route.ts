import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { response, asyncHandler } from '@/lib/response';
import { requireAuth } from '@/lib/auth';

// GET /api/dashboard
export const GET = asyncHandler(async (request: Request) => {
  const user = await requireAuth(request as NextRequest);

  // Date ranges for calculations
  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const startOfYear = new Date(today.getFullYear(), 0, 1);
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

  // Parallel queries for dashboard metrics
  const [
    // Inventory metrics
    totalInventoryItems,
    lowStockItems,
    totalInventoryValue,

    // Sales metrics
    totalSalesToday,
    totalSalesThisMonth,
    totalSalesThisYear,
    pendingSales,

    // Purchase metrics
    totalPurchasesThisMonth,
    totalPurchasesThisYear,
    pendingPurchases,

    // Employee metrics
    totalActiveEmployees,
    presentToday,

    // Recent activities
    recentSales,
    recentPurchases,
    recentAlerts,

    // Low stock items detail
    lowStockDetails
  ] = await Promise.all([
    // Inventory metrics
    db.inventoryItem.count(),
    db.inventoryItem.count({
      where: {
        quantityKg: {
          lte: db.inventoryItem.fields.minStockLevel
        }
      }
    }),
    db.inventoryItem.aggregate({
      _sum: {
        quantityKg: true
      }
    }),

    // Sales metrics
    db.sale.aggregate({
      where: {
        saleDate: {
          gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
          lt: new Date(
            today.getFullYear(),
            today.getMonth(),
            today.getDate() + 1
          )
        }
      },
      _sum: {
        totalAmount: true
      },
      _count: true
    }),
    db.sale.aggregate({
      where: {
        saleDate: {
          gte: startOfMonth
        }
      },
      _sum: {
        totalAmount: true
      },
      _count: true
    }),
    db.sale.aggregate({
      where: {
        saleDate: {
          gte: startOfYear
        }
      },
      _sum: {
        totalAmount: true
      },
      _count: true
    }),
    db.sale.count({
      where: {
        paymentStatus: 'PENDING'
      }
    }),

    // Purchase metrics
    db.purchase.aggregate({
      where: {
        purchaseDate: {
          gte: startOfMonth
        }
      },
      _sum: {
        totalAmount: true
      },
      _count: true
    }),
    db.purchase.aggregate({
      where: {
        purchaseDate: {
          gte: startOfYear
        }
      },
      _sum: {
        totalAmount: true
      },
      _count: true
    }),
    db.purchase.count({
      where: {
        paymentStatus: 'PENDING'
      }
    }),

    // Employee metrics
    db.employee.count({
      where: {
        isActive: true
      }
    }),
    db.attendanceRecord.count({
      where: {
        date: {
          gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
          lt: new Date(
            today.getFullYear(),
            today.getMonth(),
            today.getDate() + 1
          )
        },
        status: 'PRESENT'
      }
    }),

    // Recent activities
    db.sale.findMany({
      take: 5,
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        customer: {
          select: {
            name: true
          }
        }
      }
    }),
    db.purchase.findMany({
      take: 5,
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        vendor: {
          select: {
            name: true
          }
        }
      }
    }),
    db.inventoryAlert.findMany({
      take: 10,
      where: {
        isRead: false
      },
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        inventoryItem: {
          include: {
            paperType: {
              select: {
                name: true
              }
            }
          }
        }
      }
    }),

    // Low stock items detail
    db.inventoryItem.findMany({
      where: {
        quantityKg: {
          lte: db.inventoryItem.fields.minStockLevel
        }
      },
      take: 10,
      include: {
        paperType: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        quantityKg: 'asc'
      }
    })
  ]);

  // Sales trend for the last 30 days
  const salesTrend = await db.sale.groupBy({
    by: ['saleDate'],
    where: {
      saleDate: {
        gte: thirtyDaysAgo
      }
    },
    _sum: {
      totalAmount: true
    },
    _count: true,
    orderBy: {
      saleDate: 'asc'
    }
  });

  // Purchase trend for the last 30 days
  const purchaseTrend = await db.purchase.groupBy({
    by: ['purchaseDate'],
    where: {
      purchaseDate: {
        gte: thirtyDaysAgo
      }
    },
    _sum: {
      totalAmount: true
    },
    _count: true,
    orderBy: {
      purchaseDate: 'asc'
    }
  });

  // Top selling paper types this month
  const topSellingPaperTypes = await db.saleItem.groupBy({
    by: ['paperTypeId'],
    where: {
      sale: {
        saleDate: {
          gte: startOfMonth
        }
      }
    },
    _sum: {
      quantityKg: true,
      totalPrice: true
    },
    _count: true,
    orderBy: {
      _sum: {
        totalPrice: 'desc'
      }
    },
    take: 5
  });

  // Get paper type details for top selling items
  const paperTypeIds = topSellingPaperTypes.map(
    (item: any) => item.paperTypeId
  );
  const paperTypes = await db.paperType.findMany({
    where: {
      id: {
        in: paperTypeIds
      }
    },
    select: {
      id: true,
      name: true
    }
  });

  // Combine top selling data with paper type names
  const topSellingWithNames = topSellingPaperTypes.map((item: any) => {
    const paperType = paperTypes.find((pt: any) => pt.id === item.paperTypeId);
    return {
      ...item,
      paperTypeName: paperType?.name || 'Unknown'
    };
  });

  const dashboardData = {
    overview: {
      inventory: {
        totalItems: totalInventoryItems,
        lowStockItems: lowStockItems,
        totalValue: totalInventoryValue._sum.quantityKg || 0
      },
      sales: {
        today: {
          amount: totalSalesToday._sum.totalAmount || 0,
          count: totalSalesToday._count
        },
        thisMonth: {
          amount: totalSalesThisMonth._sum.totalAmount || 0,
          count: totalSalesThisMonth._count
        },
        thisYear: {
          amount: totalSalesThisYear._sum.totalAmount || 0,
          count: totalSalesThisYear._count
        },
        pending: pendingSales
      },
      purchases: {
        thisMonth: {
          amount: totalPurchasesThisMonth._sum.totalAmount || 0,
          count: totalPurchasesThisMonth._count
        },
        thisYear: {
          amount: totalPurchasesThisYear._sum.totalAmount || 0,
          count: totalPurchasesThisYear._count
        },
        pending: pendingPurchases
      },
      employees: {
        total: totalActiveEmployees,
        presentToday: presentToday,
        attendancePercentage:
          totalActiveEmployees > 0
            ? (presentToday / totalActiveEmployees) * 100
            : 0
      }
    },
    trends: {
      sales: salesTrend,
      purchases: purchaseTrend
    },
    topSellingPaperTypes: topSellingWithNames,
    recentActivities: {
      sales: recentSales,
      purchases: recentPurchases
    },
    alerts: recentAlerts,
    lowStockItems: lowStockDetails
  };

  return response.success(
    dashboardData,
    'Dashboard data retrieved successfully'
  );
});
