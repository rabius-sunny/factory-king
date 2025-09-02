import {
  format,
  parseISO,
  startOfDay,
  endOfDay,
  subDays,
  startOfMonth,
  endOfMonth
} from 'date-fns';

export function formatDate(
  date: Date | string,
  formatStr: string = 'yyyy-MM-dd'
): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, formatStr);
}

export function formatDateTime(date: Date | string): string {
  return formatDate(date, 'yyyy-MM-dd HH:mm:ss');
}

export function formatCurrency(
  amount: number | string,
  currency: string = 'INR'
): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency
  }).format(num);
}

export function formatWeight(
  weight: number | string,
  unit: string = 'kg'
): string {
  const num = typeof weight === 'string' ? parseFloat(weight) : weight;
  return `${num.toLocaleString('en-IN', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3
  })} ${unit}`;
}

export function generateOrderNumber(prefix: string): string {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, '0');
  return `${prefix}${timestamp}${random}`;
}

export function generateInvoiceNumber(): string {
  return generateOrderNumber('INV');
}

export function generateChallanNumber(): string {
  return generateOrderNumber('CH');
}

export function generatePurchaseOrderNumber(): string {
  return generateOrderNumber('PO');
}

export function getDateRange(period: string): {
  startDate: Date;
  endDate: Date;
} {
  const now = new Date();

  switch (period) {
    case 'today':
      return {
        startDate: startOfDay(now),
        endDate: endOfDay(now)
      };
    case 'yesterday':
      const yesterday = subDays(now, 1);
      return {
        startDate: startOfDay(yesterday),
        endDate: endOfDay(yesterday)
      };
    case 'last7days':
      return {
        startDate: startOfDay(subDays(now, 6)),
        endDate: endOfDay(now)
      };
    case 'last30days':
      return {
        startDate: startOfDay(subDays(now, 29)),
        endDate: endOfDay(now)
      };
    case 'thisMonth':
      return {
        startDate: startOfMonth(now),
        endDate: endOfMonth(now)
      };
    case 'lastMonth':
      const lastMonth = subDays(startOfMonth(now), 1);
      return {
        startDate: startOfMonth(lastMonth),
        endDate: endOfMonth(lastMonth)
      };
    default:
      return {
        startDate: startOfDay(now),
        endDate: endOfDay(now)
      };
  }
}

export function calculateWorkHours(
  checkIn: Date | string,
  checkOut: Date | string
): number {
  const checkInTime = typeof checkIn === 'string' ? parseISO(checkIn) : checkIn;
  const checkOutTime =
    typeof checkOut === 'string' ? parseISO(checkOut) : checkOut;

  const diffMs = checkOutTime.getTime() - checkInTime.getTime();
  return Math.round((diffMs / (1000 * 60 * 60)) * 100) / 100; // Round to 2 decimal places
}

export function calculateNetPay(
  basicSalary: number,
  overtimePay: number = 0,
  bonus: number = 0,
  deductions: number = 0
): number {
  return basicSalary + overtimePay + bonus - deductions;
}

export function isLowStock(
  currentStock: number,
  minStockLevel: number
): boolean {
  return currentStock <= minStockLevel;
}

export function getStockStatus(
  currentStock: number,
  minStockLevel: number
): 'normal' | 'low' | 'out' {
  if (currentStock <= 0) return 'out';
  if (currentStock <= minStockLevel) return 'low';
  return 'normal';
}

export function validateGST(gstNumber: string): boolean {
  const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  return gstRegex.test(gstNumber);
}

export function validatePAN(panNumber: string): boolean {
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  return panRegex.test(panNumber);
}

export function validateAadhar(aadharNumber: string): boolean {
  const aadharRegex = /^\d{12}$/;
  return aadharRegex.test(aadharNumber);
}

export function sanitizeSearchQuery(query: string): string {
  return query
    .trim()
    .replace(/[^\w\s]/gi, '') // Remove special characters
    .replace(/\s+/g, ' '); // Replace multiple spaces with single space
}

export function buildSearchCondition(
  searchQuery: string,
  fields: string[]
): string {
  if (!searchQuery.trim()) return '';

  const sanitized = sanitizeSearchQuery(searchQuery);
  const conditions = fields
    .map((field) => `${field} ILIKE '%${sanitized}%'`)
    .join(' OR ');
  return `(${conditions})`;
}

export class ApiError extends Error {
  public status: number;
  public code?: string;

  constructor(message: string, status: number = 500, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function handleApiError(error: any): {
  message: string;
  status: number;
  code?: string;
} {
  if (error instanceof ApiError) {
    return {
      message: error.message,
      status: error.status,
      code: error.code
    };
  }

  if (error.code === '23505') {
    // PostgreSQL unique violation
    return {
      message: 'Resource already exists',
      status: 409,
      code: 'DUPLICATE_RESOURCE'
    };
  }

  if (error.code === '23503') {
    // PostgreSQL foreign key violation
    return {
      message: 'Referenced resource not found',
      status: 400,
      code: 'INVALID_REFERENCE'
    };
  }

  console.error('Unhandled error:', error);
  return {
    message: 'Internal server error',
    status: 500,
    code: 'INTERNAL_ERROR'
  };
}

export function createApiResponse<T>(
  data: T,
  message: string = 'Success',
  status: number = 200
): {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
} {
  return {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString()
  };
}

export function createErrorResponse(
  message: string,
  status: number = 500,
  code?: string
): {
  success: boolean;
  message: string;
  code?: string;
  timestamp: string;
} {
  return {
    success: false,
    message,
    code,
    timestamp: new Date().toISOString()
  };
}

export function createPaginatedResponse<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
  message: string = 'Success'
): {
  success: boolean;
  message: string;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  timestamp: string;
} {
  const totalPages = Math.ceil(total / limit);

  return {
    success: true,
    message,
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    },
    timestamp: new Date().toISOString()
  };
}
