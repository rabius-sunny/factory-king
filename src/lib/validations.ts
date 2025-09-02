import { z } from 'zod';

// Common validation schemas
export const idSchema = z.string().cuid();
export const emailSchema = z.string().email();
export const phoneSchema = z
  .string()
  .regex(/^\+?[\d\s\-\(\)]+$/, 'Invalid phone number');
export const decimalSchema = z.number().positive().finite();
export const optionalDecimalSchema = z.number().positive().finite().optional();

// User schemas
export const createUserSchema = z.object({
  email: emailSchema,
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(1, 'Name is required'),
  role: z.enum(['ADMIN', 'MANAGER', 'USER']).default('USER')
});

export const updateUserSchema = createUserSchema
  .partial()
  .omit({ password: true });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required')
});

// Paper Type schemas
export const createPaperTypeSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  sizes: z.array(z.string()).min(1, 'At least one size is required')
});

export const updatePaperTypeSchema = createPaperTypeSchema.partial();

// Inventory schemas
export const createInventoryItemSchema = z.object({
  paperTypeId: idSchema,
  size: z.string().min(1, 'Size is required'),
  quantityKg: decimalSchema,
  minStockLevel: decimalSchema,
  unitCostPrice: decimalSchema,
  location: z.string().optional()
});

export const updateInventoryItemSchema = createInventoryItemSchema.partial();

export const stockAdjustmentSchema = z.object({
  inventoryItemId: idSchema,
  adjustmentType: z.enum([
    'INCREASE',
    'DECREASE',
    'DAMAGE',
    'RETURN',
    'CORRECTION'
  ]),
  quantityKg: decimalSchema,
  reason: z.string().min(1, 'Reason is required'),
  notes: z.string().optional(),
  adjustedBy: z.string().min(1, 'Adjusted by is required')
});

// Vendor schemas
export const createVendorSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  contactPerson: z.string().optional(),
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  address: z.string().optional(),
  gstNumber: z.string().optional(),
  panNumber: z.string().optional()
});

export const updateVendorSchema = createVendorSchema.partial();

// Purchase schemas
export const createPurchaseItemSchema = z.object({
  paperTypeId: idSchema,
  size: z.string().min(1, 'Size is required'),
  quantityKg: decimalSchema,
  unitPrice: decimalSchema
});

export const createPurchaseSchema = z.object({
  vendorId: idSchema,
  invoiceNumber: z.string().optional(),
  purchaseDate: z.string().datetime(),
  taxAmount: optionalDecimalSchema.default(0),
  discountAmount: optionalDecimalSchema.default(0),
  paymentMethod: z
    .enum(['CASH', 'BANK_TRANSFER', 'CHEQUE', 'UPI', 'CARD'])
    .optional(),
  notes: z.string().optional(),
  items: z
    .array(createPurchaseItemSchema)
    .min(1, 'At least one item is required')
});

export const updatePurchaseSchema = createPurchaseSchema
  .partial()
  .omit({ items: true });

// Expense schemas
export const createExpenseSchema = z.object({
  purchaseId: idSchema.optional(),
  category: z.enum([
    'RAW_MATERIAL',
    'UTILITIES',
    'MAINTENANCE',
    'TRANSPORTATION',
    'SALARIES',
    'OFFICE_SUPPLIES',
    'MARKETING',
    'OTHER'
  ]),
  description: z.string().min(1, 'Description is required'),
  amount: decimalSchema,
  expenseDate: z.string().datetime(),
  receipt: z.string().optional(),
  notes: z.string().optional()
});

export const updateExpenseSchema = createExpenseSchema.partial();

// Employee schemas
export const createEmployeeSchema = z.object({
  employeeId: z.string().min(1, 'Employee ID is required'),
  name: z.string().min(1, 'Name is required'),
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  address: z.string().optional(),
  designation: z.string().min(1, 'Designation is required'),
  department: z.string().min(1, 'Department is required'),
  salary: decimalSchema,
  joinDate: z.string().datetime(),
  bankAccountNo: z.string().optional(),
  ifscCode: z.string().optional(),
  aadharNumber: z.string().optional(),
  panNumber: z.string().optional()
});

export const updateEmployeeSchema = createEmployeeSchema
  .partial()
  .omit({ employeeId: true });

// Attendance schemas
export const createAttendanceSchema = z.object({
  employeeId: idSchema,
  date: z.string().datetime(),
  checkIn: z.string().datetime().optional(),
  checkOut: z.string().datetime().optional(),
  status: z
    .enum(['PRESENT', 'ABSENT', 'HALF_DAY', 'LATE', 'LEAVE'])
    .default('PRESENT'),
  workHours: optionalDecimalSchema,
  overtime: optionalDecimalSchema,
  notes: z.string().optional()
});

export const updateAttendanceSchema = createAttendanceSchema
  .partial()
  .omit({ employeeId: true, date: true });

// Salary Payment schemas
export const createSalaryPaymentSchema = z.object({
  employeeId: idSchema,
  month: z.number().min(1).max(12),
  year: z.number().min(2020),
  basicSalary: decimalSchema,
  overtime: optionalDecimalSchema.default(0),
  deductions: optionalDecimalSchema.default(0),
  paymentDate: z.string().datetime().optional(),
  paymentMode: z
    .enum(['CASH', 'BANK_TRANSFER', 'CHEQUE', 'UPI', 'CARD'])
    .optional(),
  notes: z.string().optional()
});

export const updateSalaryPaymentSchema = createSalaryPaymentSchema
  .partial()
  .omit({ employeeId: true, month: true, year: true });

// Customer schemas
export const createCustomerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  contactPerson: z.string().optional(),
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  address: z.string().optional(),
  gstNumber: z.string().optional(),
  creditLimit: optionalDecimalSchema
});

export const updateCustomerSchema = createCustomerSchema.partial();

// Sale schemas
export const createSaleItemSchema = z.object({
  paperTypeId: idSchema,
  size: z.string().min(1, 'Size is required'),
  quantityKg: decimalSchema,
  unitPrice: decimalSchema
});

export const createSaleSchema = z.object({
  customerId: idSchema,
  saleDate: z.string().datetime(),
  taxAmount: optionalDecimalSchema.default(0),
  discountAmount: optionalDecimalSchema.default(0),
  paymentMethod: z
    .enum(['CASH', 'BANK_TRANSFER', 'CHEQUE', 'UPI', 'CARD'])
    .optional(),
  deliveryDate: z.string().datetime().optional(),
  challanNumber: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(createSaleItemSchema).min(1, 'At least one item is required')
});

export const updateSaleSchema = createSaleSchema
  .partial()
  .omit({ items: true });

// Query schemas
export const paginationSchema = z.object({
  page: z.number().positive().default(1),
  limit: z.number().positive().max(100).default(10)
});

export const dateRangeSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional()
});

export const searchSchema = z.object({
  query: z.string().optional()
});

// Combined schemas for API endpoints
export const inventoryQuerySchema = paginationSchema.merge(searchSchema).merge(
  z.object({
    lowStock: z.boolean().optional(),
    paperTypeId: idSchema.optional()
  })
);

export const purchaseQuerySchema = paginationSchema
  .merge(dateRangeSchema)
  .merge(searchSchema)
  .merge(
    z.object({
      vendorId: idSchema.optional(),
      paymentStatus: z
        .enum(['PENDING', 'PAID', 'PARTIAL', 'OVERDUE'])
        .optional()
    })
  );

export const saleQuerySchema = paginationSchema
  .merge(dateRangeSchema)
  .merge(searchSchema)
  .merge(
    z.object({
      customerId: idSchema.optional(),
      paymentStatus: z
        .enum(['PENDING', 'PAID', 'PARTIAL', 'OVERDUE'])
        .optional(),
      deliveryStatus: z
        .enum(['PENDING', 'DISPATCHED', 'DELIVERED', 'CANCELLED'])
        .optional()
    })
  );

export const employeeQuerySchema = paginationSchema.merge(searchSchema).merge(
  z.object({
    department: z.string().optional(),
    isActive: z.boolean().optional()
  })
);

export const attendanceQuerySchema = paginationSchema
  .merge(dateRangeSchema)
  .merge(
    z.object({
      employeeId: idSchema.optional(),
      status: z
        .enum(['PRESENT', 'ABSENT', 'HALF_DAY', 'LATE', 'LEAVE'])
        .optional()
    })
  );

export const expenseQuerySchema = paginationSchema
  .merge(dateRangeSchema)
  .merge(searchSchema)
  .merge(
    z.object({
      category: z
        .enum([
          'RAW_MATERIAL',
          'UTILITIES',
          'MAINTENANCE',
          'TRANSPORTATION',
          'SALARIES',
          'OFFICE_SUPPLIES',
          'MARKETING',
          'OTHER'
        ])
        .optional()
    })
  );

// Type exports
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreatePaperTypeInput = z.infer<typeof createPaperTypeSchema>;
export type UpdatePaperTypeInput = z.infer<typeof updatePaperTypeSchema>;
export type CreateInventoryItemInput = z.infer<
  typeof createInventoryItemSchema
>;
export type UpdateInventoryItemInput = z.infer<
  typeof updateInventoryItemSchema
>;
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;
export type CreateVendorInput = z.infer<typeof createVendorSchema>;
export type UpdateVendorInput = z.infer<typeof updateVendorSchema>;
export type CreatePurchaseInput = z.infer<typeof createPurchaseSchema>;
export type UpdatePurchaseInput = z.infer<typeof updatePurchaseSchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type CreateAttendanceInput = z.infer<typeof createAttendanceSchema>;
export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>;
export type CreateSalaryPaymentInput = z.infer<
  typeof createSalaryPaymentSchema
>;
export type UpdateSalaryPaymentInput = z.infer<
  typeof updateSalaryPaymentSchema
>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type CreateSaleInput = z.infer<typeof createSaleSchema>;
export type UpdateSaleInput = z.infer<typeof updateSaleSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
export type DateRangeInput = z.infer<typeof dateRangeSchema>;
export type SearchInput = z.infer<typeof searchSchema>;
