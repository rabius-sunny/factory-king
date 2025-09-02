# Rolling Paper Factory Management System - Backend

A comprehensive backend application for managing a rolling paper manufacturing factory built with Next.js, TypeScript, Prisma ORM, and PostgreSQL.

## 🚀 Features

### 📦 Inventory Management

- Track rolling paper inventory in kilograms (kg)
- Manage different paper sizes and types
- Real-time stock level monitoring
- Low stock alerts and notifications
- Inventory adjustment capabilities
- Stock movement tracking with audit trails

### 💰 Purchase & Expense Tracking

- Record paper purchase transactions with costs
- Maintain comprehensive purchase history
- Vendor management system
- Expense categorization and reporting
- Purchase order generation
- Payment status tracking

### 👥 Employee Management

- Digital attendance tracking system
- Employee profile management
- Payment history and records
- Employee performance metrics
- Department and designation management
- Salary payment tracking

### 📊 Sales & Distribution

- Invoice and delivery challan generation
- Track outgoing paper stock per sale
- Customer management system
- Sales history and analytics
- Inventory deduction on sales
- Payment and delivery status tracking

### 📈 Dashboard & Reporting

- Comprehensive overview dashboard with key metrics
- Real-time data visualization
- Stock levels, purchase summaries, expense tracking
- Salary overviews and sales performance
- Export functionality for reports (PDF/Excel/CSV)
- Date-range filtering for all reports

### 🔐 Authentication & Security

- JWT-based authentication
- Role-based access control (Admin, Manager, User)
- Audit logging for critical operations
- Secure password hashing

## 🛠 Tech Stack

- **Backend Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Database**: PostgreSQL 15
- **ORM**: Prisma ORM
- **Authentication**: JWT with bcryptjs
- **Validation**: Zod schemas
- **Email**: Nodemailer
- **Reports**: jsPDF, XLSX
- **Containerization**: Docker & Docker Compose

## 📋 Prerequisites

- Node.js 18+
- Docker and Docker Compose
- PostgreSQL 15 (or use Docker)
- Git

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd factory-management
```

### 2. Environment Setup

```bash
# Copy environment file
cp .env.example .env

# Edit the .env file with your configuration
# Update database credentials, JWT secret, email settings, etc.
```

### 3. Start Database (Docker)

```bash
# Start PostgreSQL and Redis containers
docker-compose up -d

# For production
docker-compose -f docker-compose.prod.yml up -d
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Database Setup

```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate deploy

# Seed the database with sample data
npm run db:seed
```

### 6. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## 📁 Project Structure

```
factory-management/
├── app/                          # Next.js App Router
│   └── api/                      # API Routes
│       ├── auth/                 # Authentication endpoints
│       ├── inventory/            # Inventory management
│       ├── purchases/            # Purchase management
│       ├── sales/                # Sales management
│       ├── employees/            # Employee management
│       ├── attendance/           # Attendance tracking
│       ├── vendors/              # Vendor management
│       ├── customers/            # Customer management
│       ├── paper-types/          # Paper type management
│       ├── dashboard/            # Dashboard analytics
│       └── reports/              # Report generation
├── src/
│   ├── lib/                      # Utility libraries
│   │   ├── auth.ts              # Authentication utilities
│   │   ├── db.ts                # Database connection
│   │   ├── validations.ts       # Zod validation schemas
│   │   ├── response.ts          # API response helpers
│   │   ├── audit.ts             # Audit logging
│   │   ├── email.ts             # Email service
│   │   └── reports.ts           # Report generation
│   └── db/
│       └── seed.ts              # Database seeding script
├── prisma/
│   └── schema.prisma            # Database schema
├── scripts/                     # Utility scripts
│   ├── backup.sh               # Database backup
│   ├── restore.sh              # Database restore
│   └── postgres-init.sh        # PostgreSQL optimization
├── docker-compose.yml          # Development containers
├── docker-compose.prod.yml     # Production containers
└── redis.conf                 # Redis configuration
```

## 🔗 API Endpoints

### Authentication

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user

### Paper Types

- `GET /api/paper-types` - List paper types
- `POST /api/paper-types` - Create paper type
- `GET /api/paper-types/[id]` - Get paper type
- `PUT /api/paper-types/[id]` - Update paper type
- `DELETE /api/paper-types/[id]` - Delete paper type

### Inventory

- `GET /api/inventory` - List inventory items
- `POST /api/inventory` - Create inventory item
- `POST /api/inventory/adjust-stock` - Stock adjustment

### Vendors

- `GET /api/vendors` - List vendors
- `POST /api/vendors` - Create vendor

### Purchases

- `GET /api/purchases` - List purchases
- `POST /api/purchases` - Create purchase

### Customers

- `GET /api/customers` - List customers
- `POST /api/customers` - Create customer

### Sales

- `GET /api/sales` - List sales
- `POST /api/sales` - Create sale

### Employees

- `GET /api/employees` - List employees
- `POST /api/employees` - Create employee

### Attendance

- `GET /api/attendance` - List attendance records
- `POST /api/attendance` - Create attendance record
- `PATCH /api/attendance` - Bulk attendance update

### Dashboard

- `GET /api/dashboard` - Get dashboard analytics

### Reports

- `GET /api/reports/inventory` - Generate inventory report
- `GET /api/reports/sales` - Generate sales report
- `GET /api/reports/purchases` - Generate purchase report
- `GET /api/reports/attendance` - Generate attendance report

## 🔧 Configuration

### Environment Variables

```bash
# Database
DATABASE_URL="postgresql://factory_user:factory_password@localhost:5432/factory_management?schema=public"

# Authentication
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_EXPIRES_IN="7d"

# Email Configuration
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"
SMTP_FROM="factory@yourcompany.com"

# Application
NODE_ENV="development"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# File Storage
UPLOAD_PATH="./uploads"
MAX_FILE_SIZE="10485760"

# Reports
REPORTS_DIR="./reports"

# Backup
BACKUP_PATH="./backups"
BACKUP_RETENTION_DAYS=30

# Alerts
LOW_STOCK_THRESHOLD=100
```

## 📊 Database Schema

The application uses a comprehensive PostgreSQL schema with the following main entities:

- **Users**: Authentication and authorization
- **PaperTypes**: Different types of rolling papers
- **InventoryItems**: Stock management with quantities and locations
- **Vendors**: Supplier information
- **Purchases**: Purchase orders and transactions
- **Customers**: Customer information and credit management
- **Sales**: Sales transactions and invoices
- **Employees**: Employee profiles and information
- **AttendanceRecords**: Daily attendance tracking
- **SalaryPayments**: Employee salary management
- **AuditLogs**: System activity tracking

## 🔄 Development Workflow

### Database Operations

```bash
# Create and apply new migration
npx prisma migrate dev --name migration_name

# Reset database (development only)
npx prisma migrate reset

# Generate Prisma client after schema changes
npx prisma generate

# Open Prisma Studio
npx prisma studio

# Seed database
npm run db:seed
```

### Backup & Restore

```bash
# Create database backup
./scripts/backup.sh

# Restore from backup
./scripts/restore.sh ./backups/factory_db_backup_20241202_143000.sql.gz
```

## 📈 Monitoring & Maintenance

### Health Checks

- Database connection monitoring
- Email service verification
- Background job status

### Logging

- API request/response logging
- Error tracking and alerting
- Audit trail for all critical operations

### Performance

- Database query optimization
- Connection pooling
- Caching with Redis

## 🛡 Security Features

- JWT-based authentication with refresh tokens
- Role-based access control (RBAC)
- Input validation with Zod schemas
- SQL injection prevention via Prisma ORM
- Password hashing with bcryptjs
- Rate limiting for API endpoints
- Audit logging for compliance

## 📧 Email Notifications

The system automatically sends email notifications for:

- Low stock alerts to managers
- Payment reminders to customers
- Salary slips to employees
- Invoice delivery to customers

## 📋 Default Users (After Seeding)

- **Admin**: admin@factory.com / admin123
- **Manager**: manager@factory.com / manager123

## 🚀 Production Deployment

### Docker Production Setup

```bash
# Build and start production containers
docker-compose -f docker-compose.prod.yml up -d

# Check logs
docker-compose -f docker-compose.prod.yml logs -f

# Scale services (if needed)
docker-compose -f docker-compose.prod.yml up -d --scale app=3
```

### Production Considerations

1. **Environment Variables**: Update all secrets and credentials
2. **Database**: Use managed PostgreSQL service for production
3. **File Storage**: Configure cloud storage for uploads and reports
4. **Monitoring**: Set up application monitoring and alerting
5. **Backup**: Schedule automated database backups
6. **SSL**: Configure HTTPS with proper certificates
7. **Load Balancing**: Use reverse proxy (nginx) for load balancing

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run end-to-end tests
npm run test:e2e
```

## 📝 API Documentation

The API follows RESTful conventions and returns consistent JSON responses:

```json
{
  "success": true,
  "data": {...},
  "message": "Operation completed successfully",
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

Error responses:

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

## 🔧 Troubleshooting

### Common Issues

1. **Database Connection Error**

   - Check if PostgreSQL is running
   - Verify DATABASE_URL in .env file
   - Ensure database exists and migrations are applied

2. **Authentication Issues**

   - Verify JWT_SECRET is set
   - Check token expiration
   - Ensure user has correct permissions

3. **Email Notifications Not Working**
   - Verify SMTP configuration
   - Check email credentials
   - Test email connection

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For support and questions:

- Create an issue in the repository
- Contact the development team
- Check the documentation wiki

---

**Built with ❤️ for efficient factory management**
