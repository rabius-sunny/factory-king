---
applyTo: '**'
---

# Instruction for Backend Development

# Rolling Paper Factory Management System - Backend Development

Create a complete Backend application for managing a rolling paper manufacturing factory with the following specifications:

## Tech Stack Requirements

- **Backend**: Next.js api route handlers + server actions (already setup boilerplate project)
- **Database**: PostgreSQL with Docker containerization
- **ORM**: Prisma ORM with TypeScript

## Core Features to Implement

### 1. Inventory Management

- Track rolling paper inventory in kilograms (kg)
- Manage different paper sizes and types
- Real-time stock level monitoring
- Low stock alerts and notifications
- Inventory adjustment capabilities

### 2. Purchase & Expense Tracking

- Record paper purchase transactions with costs
- Maintain comprehensive purchase history
- Vendor management system
- Expense categorization and reporting
- Purchase order generation

### 3. Employee Management

- Digital attendance tracking system
- Employee profile management
- Payment history and records
- Employee performance metrics

### 4. Sales & Distribution

- Invoice and delivery challan generation
- Track outgoing paper stock per sale
- Customer management system
- Sales history and analytics
- Inventory deduction on sales

### 5. Dashboard & Reporting

- Comprehensive overview dashboard with key metrics
- Real-time data visualization (charts, graphs)
- Stock levels, purchase summaries, expense tracking
- Salary overviews and sales performance
- Export functionality for reports (PDF/Excel)
- Date-range filtering for all reports

## Technical Implementation Requirements

### Database Schema

- Design normalized, efficient and performant database schema using Prisma ORM
- Include tables for: inventory, purchases, employees, attendance, sales, invoices
- Implement proper relationships and constraints
- Add indexes for performance optimization
- Make strategically efficient queries
- Use denormalized columns where it makes sense for read-heavy operations and where relations aren't necessary

### API Development

- RESTful API endpoints using Next.js API routes and server actions for tiny actions (and other places where appropriate)
- Proper error handling and validation
- With zod schema for create and update data, zod schema can be used for validation in both frontend and backend.
- Implement CRUD operations for all entities
- Add pagination for large datasets

### DevOps & Deployment

- Docker containerization for PostgreSQL
- Environment configuration for development/production
- Database migration scripts
- Optimized prod docker production config for PostgreSQL
- Proper TypeScript typing throughout

## Additional Features to Include

- Search functionality across all modules
- Data backup and restore capabilities
- Audit logs for critical operations
- Print-friendly invoice/challan templates

# Instruction for Frontend Development

# Rolling Paper Factory Management System - Frontend Development

Create a complete frontend application for managing a rolling paper manufacturing factory with the backend knowledge describe above and the following specifications:

## Tech Stack Requirements

- **Frontend & Backend**: React- Nextjs in Bun with TypeScript (already setup boilerplate project)
- **ORM**: Drizzle ORM with TypeScript
- **UI Components**: shadcn/ui component library
- **Forms**: React Hook Form with Zod validation
- **Styling**: Tailwind CSS
- **Data Fetching**: SWR

### Frontend Components

- Responsive design using shadcn/ui components
- Form validation with React Hook Form + Zod
- Data tables with pagination
- Modal dialogs for create/edit operations
- Loading states and error handling
- Fully Mobile-responsive design

### Core Files & Folders

- `app/`: Nextjs app routes and pages
- `components/`: Reusable React components
- `lib/`: Shared utilities and helpers, including validations and schemas
- `types/`: Type definitions and interfaces
- `hooks/`: Custom React hooks
- `services/`: internal and external services
- `middleware/`: Custom middleware functions
- `config/`: Application configuration and constants
- `docs/API.md`: Type definitions for API responses and requests for data fetching and mutating
- `docs/postman-collection.json`: postman collection

### Essential Commands

```bash
# Development
bun run dev        # Start Dev Server
bun run check      # Type check all over the app

# Production server
bun run build      # Build the app
bun run start      # Start the built production app

```

## Code Patterns & Conventions

### New component Layout

```tsx
export default function Component() {
  return <div>Component</div>;
}
```

if receives props,

```tsx
type TProps = {
  name: type;
};

export default function Component({ name }: TProps) {
  return <div>Component</div>;
}
```

## Others instruction

- Do not create too much files to solve a problem
- When you are instructed for modifying a file, do not modify other files related without permission
- Always use `useAsync` function defined in `hooks/useAsync.ts` for data fetching with proper loading state and error handling.
- Use Shadcn for UI components, if any others components needed, create yourself with tailwindcss inside the `src/components/custom-ui` folder.
- Frontend application is mobile-heavy, so super responsive and slick design is a must.
