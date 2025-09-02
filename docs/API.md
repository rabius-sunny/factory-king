# Factory Management System API Documentation

## Base URL

```
http://localhost:3000/api
```

## Authentication

All protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <jwt_token>
```

### Login

```http
POST /auth/login
Content-Type: application/json

{
  "email": "admin@factory.com",
  "password": "admin123"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "clx1234567890",
      "email": "admin@factory.com",
      "name": "Factory Admin",
      "role": "ADMIN"
    }
  },
  "message": "Login successful"
}
```

## Paper Types Management

### List Paper Types

```http
GET /paper-types?page=1&limit=10&query=standard
Authorization: Bearer <token>
```

### Create Paper Type

```http
POST /paper-types
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Premium Rolling Paper",
  "description": "High-quality premium rolling paper",
  "sizes": ["King Size", "Regular", "Single Wide"]
}
```

### Get Paper Type

```http
GET /paper-types/{id}
Authorization: Bearer <token>
```

### Update Paper Type

```http
PUT /paper-types/{id}
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Updated Paper Type",
  "description": "Updated description",
  "sizes": ["King Size", "Regular"]
}
```

### Delete Paper Type

```http
DELETE /paper-types/{id}
Authorization: Bearer <token>
```

## Inventory Management

### List Inventory Items

```http
GET /inventory?page=1&limit=10&lowStock=true&paperTypeId=clx123
Authorization: Bearer <token>
```

### Create Inventory Item

```http
POST /inventory
Authorization: Bearer <token>
Content-Type: application/json

{
  "paperTypeId": "clx1234567890",
  "size": "King Size",
  "quantityKg": 500,
  "minStockLevel": 100,
  "unitCostPrice": 25.50,
  "location": "Warehouse A1"
}
```

### Stock Adjustment

```http
POST /inventory/adjust-stock
Authorization: Bearer <token>
Content-Type: application/json

{
  "inventoryItemId": "clx1234567890",
  "adjustmentType": "INCREASE",
  "quantityKg": 100,
  "reason": "New stock received",
  "notes": "Restocking from purchase order #1001",
  "adjustedBy": "Manager Name"
}
```

## Vendor Management

### List Vendors

```http
GET /vendors?page=1&limit=10&query=paper
Authorization: Bearer <token>
```

### Create Vendor

```http
POST /vendors
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Paper Supply Co.",
  "contactPerson": "John Smith",
  "email": "john@papersupply.com",
  "phone": "+1-555-0101",
  "address": "123 Industrial Ave, Paper City, PC 12345",
  "gstNumber": "GST123456789",
  "panNumber": "ABCDE1234F"
}
```

## Purchase Management

### List Purchases

```http
GET /purchases?page=1&limit=10&startDate=2024-01-01&endDate=2024-12-31&vendorId=clx123&paymentStatus=PENDING
Authorization: Bearer <token>
```

### Create Purchase

```http
POST /purchases
Authorization: Bearer <token>
Content-Type: application/json

{
  "vendorId": "clx1234567890",
  "invoiceNumber": "INV-2024-001",
  "purchaseDate": "2024-12-02T10:00:00.000Z",
  "taxAmount": 500,
  "discountAmount": 100,
  "paymentMethod": "BANK_TRANSFER",
  "notes": "Bulk order for Q4",
  "items": [
    {
      "paperTypeId": "clx1234567890",
      "size": "King Size",
      "quantityKg": 1000,
      "unitPrice": 25.50
    },
    {
      "paperTypeId": "clx1234567891",
      "size": "Regular",
      "quantityKg": 500,
      "unitPrice": 20.00
    }
  ]
}
```

## Customer Management

### List Customers

```http
GET /customers?page=1&limit=10&query=smoke
Authorization: Bearer <token>
```

### Create Customer

```http
POST /customers
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Smoke Shop Central",
  "contactPerson": "Alice Brown",
  "email": "alice@smokeshop.com",
  "phone": "+1-555-0201",
  "address": "321 Retail St, Commerce City, CC 22222",
  "gstNumber": "GST111222333",
  "creditLimit": 50000
}
```

## Sales Management

### List Sales

```http
GET /sales?page=1&limit=10&startDate=2024-01-01&endDate=2024-12-31&customerId=clx123&paymentStatus=PAID&deliveryStatus=DELIVERED
Authorization: Bearer <token>
```

### Create Sale

```http
POST /sales
Authorization: Bearer <token>
Content-Type: application/json

{
  "customerId": "clx1234567890",
  "saleDate": "2024-12-02T14:00:00.000Z",
  "taxAmount": 200,
  "discountAmount": 50,
  "paymentMethod": "BANK_TRANSFER",
  "deliveryDate": "2024-12-05T10:00:00.000Z",
  "challanNumber": "CH-2024-001",
  "notes": "Urgent delivery required",
  "items": [
    {
      "paperTypeId": "clx1234567890",
      "size": "King Size",
      "quantityKg": 100,
      "unitPrice": 30.00
    }
  ]
}
```

## Employee Management

### List Employees

```http
GET /employees?page=1&limit=10&query=david&department=production&isActive=true
Authorization: Bearer <token>
```

### Create Employee

```http
POST /employees
Authorization: Bearer <token>
Content-Type: application/json

{
  "employeeId": "EMP006",
  "name": "Jane Doe",
  "email": "jane@factory.com",
  "phone": "+1-555-0306",
  "address": "666 New St, Factory Town, FT 55560",
  "designation": "Quality Analyst",
  "department": "Quality Control",
  "salary": 48000,
  "joinDate": "2024-12-01T00:00:00.000Z",
  "bankAccountNo": "6789012345",
  "ifscCode": "BANK0001234",
  "aadharNumber": "1234-5678-9012",
  "panNumber": "ABCDE1234F"
}
```

## Attendance Management

### List Attendance

```http
GET /attendance?page=1&limit=10&startDate=2024-12-01&endDate=2024-12-31&employeeId=clx123&status=PRESENT
Authorization: Bearer <token>
```

### Create Attendance Record

```http
POST /attendance
Authorization: Bearer <token>
Content-Type: application/json

{
  "employeeId": "clx1234567890",
  "date": "2024-12-02T00:00:00.000Z",
  "checkIn": "2024-12-02T09:00:00.000Z",
  "checkOut": "2024-12-02T17:30:00.000Z",
  "status": "PRESENT",
  "notes": "Regular working day"
}
```

### Bulk Attendance Update

```http
PATCH /attendance
Authorization: Bearer <token>
Content-Type: application/json

{
  "date": "2024-12-02T00:00:00.000Z",
  "employeeAttendance": [
    {
      "employeeId": "clx1234567890",
      "status": "PRESENT",
      "checkIn": "2024-12-02T09:00:00.000Z",
      "checkOut": "2024-12-02T17:30:00.000Z",
      "notes": "On time"
    },
    {
      "employeeId": "clx1234567891",
      "status": "ABSENT",
      "notes": "Sick leave"
    }
  ]
}
```

## Dashboard Analytics

### Get Dashboard Data

```http
GET /dashboard
Authorization: Bearer <token>
```

**Response includes:**

- Inventory overview (total items, low stock, total value)
- Sales metrics (today, this month, this year)
- Purchase summaries
- Employee attendance statistics
- Recent activities
- Alerts and notifications
- Sales/purchase trends
- Top-selling paper types

## Reports Generation

### Inventory Report

```http
GET /reports/inventory?format=excel&lowStockOnly=false
Authorization: Bearer <token>
```

### Sales Report

```http
GET /reports/sales?format=pdf&startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

### Purchase Report

```http
GET /reports/purchases?format=csv&startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

### Attendance Report

```http
GET /reports/attendance?format=excel&startDate=2024-12-01&endDate=2024-12-31&employeeId=clx123
Authorization: Bearer <token>
```

## Error Responses

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": "Error message describing what went wrong",
  "code": "ERROR_CODE"
}
```

### Common HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict
- `422` - Validation Error
- `500` - Internal Server Error

## Pagination

List endpoints support pagination with these query parameters:

- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10, max: 100)

Paginated responses include pagination metadata:

```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

## Query Parameters

### Common Filters

- `query` - Search text (searches across relevant fields)
- `startDate` - Start date for date range filters (ISO 8601 format)
- `endDate` - End date for date range filters (ISO 8601 format)

### Inventory Specific

- `lowStock` - Filter for low stock items (boolean)
- `paperTypeId` - Filter by paper type

### Purchase/Sales Specific

- `vendorId` / `customerId` - Filter by vendor or customer
- `paymentStatus` - Filter by payment status (PENDING, PAID, PARTIAL, OVERDUE)
- `deliveryStatus` - Filter by delivery status (PENDING, DISPATCHED, DELIVERED, CANCELLED)

### Employee Specific

- `department` - Filter by department
- `isActive` - Filter by active status (boolean)

### Attendance Specific

- `employeeId` - Filter by employee
- `status` - Filter by attendance status (PRESENT, ABSENT, HALF_DAY, LATE, LEAVE)

## Rate Limiting

API endpoints are rate-limited to prevent abuse:

- 100 requests per minute per IP address
- 1000 requests per hour per authenticated user

## Data Validation

All request bodies are validated using Zod schemas. Validation errors return detailed information about invalid fields:

```json
{
  "success": false,
  "error": "Validation failed",
  "validation": [
    {
      "field": "email",
      "message": "Invalid email format"
    },
    {
      "field": "quantityKg",
      "message": "Expected number, received string"
    }
  ]
}
```
