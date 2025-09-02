import { PrismaClient } from '@prisma/client';
import { auth } from '../lib/auth';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  try {
    // Create admin user
    console.log('Creating admin user...');
    const hashedPassword = await auth.hashPassword('admin123');

    const adminUser = await prisma.user.upsert({
      where: { email: 'admin@factory.com' },
      update: {},
      create: {
        email: 'admin@factory.com',
        password: hashedPassword,
        name: 'Factory Admin',
        role: 'ADMIN'
      }
    });
    console.log('✅ Admin user created:', adminUser.email);

    // Create manager user
    console.log('Creating manager user...');
    const managerPassword = await auth.hashPassword('manager123');

    const managerUser = await prisma.user.upsert({
      where: { email: 'manager@factory.com' },
      update: {},
      create: {
        email: 'manager@factory.com',
        password: managerPassword,
        name: 'Factory Manager',
        role: 'MANAGER'
      }
    });
    console.log('✅ Manager user created:', managerUser.email);

    // Create paper types
    console.log('Creating paper types...');
    const paperTypes = [
      {
        name: 'Standard Rolling Paper',
        description: 'Standard quality rolling paper for general use',
        sizes: ['King Size', 'Regular', 'Single Wide']
      },
      {
        name: 'Premium Rolling Paper',
        description: 'High-quality premium rolling paper',
        sizes: ['King Size', 'Regular']
      },
      {
        name: 'Organic Rolling Paper',
        description: 'Organic and natural rolling paper',
        sizes: ['King Size', 'Regular', 'Single Wide']
      },
      {
        name: 'Flavored Rolling Paper',
        description: 'Various flavored rolling papers',
        sizes: ['King Size', 'Regular']
      }
    ];

    const createdPaperTypes = [];
    for (const paperType of paperTypes) {
      const created = await prisma.paperType.upsert({
        where: { name: paperType.name },
        update: paperType,
        create: paperType
      });
      createdPaperTypes.push(created);
      console.log(`✅ Paper type created: ${created.name}`);
    }

    // Create inventory items
    console.log('Creating inventory items...');
    const inventoryData = [
      // Standard Rolling Paper
      {
        paperTypeId: createdPaperTypes[0].id,
        size: 'King Size',
        quantity: 500,
        minStock: 100,
        unitCost: 25.5,
        location: 'Warehouse A1'
      },
      {
        paperTypeId: createdPaperTypes[0].id,
        size: 'Regular',
        quantity: 750,
        minStock: 150,
        unitCost: 20.0,
        location: 'Warehouse A1'
      },
      {
        paperTypeId: createdPaperTypes[0].id,
        size: 'Single Wide',
        quantity: 300,
        minStock: 80,
        unitCost: 15.75,
        location: 'Warehouse A2'
      },

      // Premium Rolling Paper
      {
        paperTypeId: createdPaperTypes[1].id,
        size: 'King Size',
        quantity: 200,
        minStock: 50,
        unitCost: 45.0,
        location: 'Warehouse B1'
      },
      {
        paperTypeId: createdPaperTypes[1].id,
        size: 'Regular',
        quantity: 350,
        minStock: 75,
        unitCost: 35.0,
        location: 'Warehouse B1'
      },

      // Organic Rolling Paper
      {
        paperTypeId: createdPaperTypes[2].id,
        size: 'King Size',
        quantity: 150,
        minStock: 40,
        unitCost: 55.0,
        location: 'Warehouse C1'
      },
      {
        paperTypeId: createdPaperTypes[2].id,
        size: 'Regular',
        quantity: 250,
        minStock: 60,
        unitCost: 45.0,
        location: 'Warehouse C1'
      },
      {
        paperTypeId: createdPaperTypes[2].id,
        size: 'Single Wide',
        quantity: 100,
        minStock: 30,
        unitCost: 40.0,
        location: 'Warehouse C2'
      },

      // Flavored Rolling Paper
      {
        paperTypeId: createdPaperTypes[3].id,
        size: 'King Size',
        quantity: 75,
        minStock: 20,
        unitCost: 60.0,
        location: 'Warehouse D1'
      },
      {
        paperTypeId: createdPaperTypes[3].id,
        size: 'Regular',
        quantity: 125,
        minStock: 35,
        unitCost: 50.0,
        location: 'Warehouse D1'
      }
    ];

    for (const item of inventoryData) {
      await prisma.inventoryItem.upsert({
        where: {
          paperTypeId_size: {
            paperTypeId: item.paperTypeId,
            size: item.size
          }
        },
        update: {
          quantityKg: item.quantity,
          unitCostPrice: item.unitCost
        },
        create: {
          paperTypeId: item.paperTypeId,
          size: item.size,
          quantityKg: item.quantity,
          minStockLevel: item.minStock,
          unitCostPrice: item.unitCost,
          location: item.location,
          lastRestockDate: new Date()
        }
      });
    }
    console.log('✅ Inventory items created');

    // Create vendors
    console.log('Creating vendors...');
    const vendors = [
      {
        name: 'Paper Supply Co.',
        contactPerson: 'John Smith',
        email: 'john@papersupply.com',
        phone: '+1-555-0101',
        address: '123 Industrial Ave, Paper City, PC 12345',
        gstNumber: 'GST123456789',
        panNumber: 'ABCDE1234F'
      },
      {
        name: 'Premium Paper Ltd.',
        contactPerson: 'Sarah Johnson',
        email: 'sarah@premiumpaper.com',
        phone: '+1-555-0102',
        address: '456 Manufacturing St, Industry Town, IT 67890',
        gstNumber: 'GST987654321',
        panNumber: 'FGHIJ5678K'
      },
      {
        name: 'Organic Materials Inc.',
        contactPerson: 'Mike Wilson',
        email: 'mike@organicmat.com',
        phone: '+1-555-0103',
        address: '789 Green Way, Eco City, EC 11111',
        gstNumber: 'GST456789123',
        panNumber: 'KLMNO9012P'
      }
    ];

    const createdVendors = [];
    for (const vendor of vendors) {
      // Check if vendor already exists
      const existingVendor = await prisma.vendor.findFirst({
        where: { name: vendor.name }
      });

      let created;
      if (existingVendor) {
        // Update existing vendor
        created = await prisma.vendor.update({
          where: { id: existingVendor.id },
          data: vendor
        });
      } else {
        // Create new vendor
        created = await prisma.vendor.create({
          data: vendor
        });
      }

      createdVendors.push(created);
      console.log(`✅ Vendor created: ${created.name}`);
    }

    // Create customers
    console.log('Creating customers...');
    const customers = [
      {
        name: 'Smoke Shop Central',
        contactPerson: 'Alice Brown',
        email: 'alice@smokeshop.com',
        phone: '+1-555-0201',
        address: '321 Retail St, Commerce City, CC 22222',
        gstNumber: 'GST111222333',
        creditLimit: 50000
      },
      {
        name: 'Premium Tobacco Store',
        contactPerson: 'Bob Davis',
        email: 'bob@premiumtobacco.com',
        phone: '+1-555-0202',
        address: '654 Shopping Blvd, Market Town, MT 33333',
        gstNumber: 'GST444555666',
        creditLimit: 75000
      },
      {
        name: 'Wholesale Distributors',
        contactPerson: 'Carol White',
        email: 'carol@wholesale.com',
        phone: '+1-555-0203',
        address: '987 Distribution Dr, Logistics City, LC 44444',
        gstNumber: 'GST777888999',
        creditLimit: 100000
      }
    ];

    const createdCustomers = [];
    for (const customer of customers) {
      // Check if customer already exists
      const existingCustomer = await prisma.customer.findFirst({
        where: { name: customer.name }
      });

      let created;
      if (existingCustomer) {
        // Update existing customer
        created = await prisma.customer.update({
          where: { id: existingCustomer.id },
          data: customer
        });
      } else {
        // Create new customer
        created = await prisma.customer.create({
          data: customer
        });
      }

      createdCustomers.push(created);
      console.log(`✅ Customer created: ${created.name}`);
    }

    // Create employees
    console.log('Creating employees...');
    const employees = [
      {
        employeeId: 'EMP001',
        name: 'David Wilson',
        email: 'david@factory.com',
        phone: '+1-555-0301',
        address: '111 Worker St, Factory Town, FT 55555',
        designation: 'Production Manager',
        department: 'Production',
        salary: 55000,
        joinDate: new Date('2023-01-15'),
        bankAccountNo: '1234567890',
        ifscCode: 'BANK0001234'
      },
      {
        employeeId: 'EMP002',
        name: 'Emma Garcia',
        email: 'emma@factory.com',
        phone: '+1-555-0302',
        address: '222 Employee Ave, Factory Town, FT 55556',
        designation: 'Quality Control Specialist',
        department: 'Quality Control',
        salary: 45000,
        joinDate: new Date('2023-02-01'),
        bankAccountNo: '2345678901',
        ifscCode: 'BANK0001234'
      },
      {
        employeeId: 'EMP003',
        name: 'Frank Miller',
        email: 'frank@factory.com',
        phone: '+1-555-0303',
        address: '333 Staff Rd, Factory Town, FT 55557',
        designation: 'Machine Operator',
        department: 'Production',
        salary: 35000,
        joinDate: new Date('2023-03-10'),
        bankAccountNo: '3456789012',
        ifscCode: 'BANK0001234'
      },
      {
        employeeId: 'EMP004',
        name: 'Grace Lee',
        email: 'grace@factory.com',
        phone: '+1-555-0304',
        address: '444 Personnel Ln, Factory Town, FT 55558',
        designation: 'Warehouse Supervisor',
        department: 'Logistics',
        salary: 42000,
        joinDate: new Date('2023-04-05'),
        bankAccountNo: '4567890123',
        ifscCode: 'BANK0001234'
      },
      {
        employeeId: 'EMP005',
        name: 'Henry Adams',
        email: 'henry@factory.com',
        phone: '+1-555-0305',
        address: '555 Team Dr, Factory Town, FT 55559',
        designation: 'Maintenance Technician',
        department: 'Maintenance',
        salary: 38000,
        joinDate: new Date('2023-05-20'),
        bankAccountNo: '5678901234',
        ifscCode: 'BANK0001234'
      }
    ];

    const createdEmployees = [];
    for (const employee of employees) {
      const created = await prisma.employee.upsert({
        where: { employeeId: employee.employeeId },
        update: employee,
        create: employee
      });
      createdEmployees.push(created);
      console.log(
        `✅ Employee created: ${created.name} (${created.employeeId})`
      );
    }

    // Create sample attendance records for the current month
    console.log('Creating sample attendance records...');
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const daysInMonth = new Date(
      today.getFullYear(),
      today.getMonth() + 1,
      0
    ).getDate();

    for (let day = 1; day <= Math.min(daysInMonth, today.getDate()); day++) {
      const date = new Date(today.getFullYear(), today.getMonth(), day);

      // Skip weekends
      if (date.getDay() === 0 || date.getDay() === 6) continue;

      for (const employee of createdEmployees) {
        const isPresent = Math.random() > 0.1; // 90% attendance rate
        const status = isPresent ? 'PRESENT' : 'ABSENT';

        let checkIn = null;
        let checkOut = null;
        let workHours = null;
        let overtime = 0;

        if (isPresent) {
          const baseCheckIn = new Date(date);
          baseCheckIn.setHours(9, 0, 0, 0); // 9 AM
          checkIn = new Date(
            baseCheckIn.getTime() + Math.random() * 30 * 60 * 1000
          ); // Random 0-30 min late

          const baseCheckOut = new Date(date);
          baseCheckOut.setHours(17, 0, 0, 0); // 5 PM
          checkOut = new Date(
            baseCheckOut.getTime() + Math.random() * 60 * 60 * 1000
          ); // Random 0-60 min overtime

          workHours =
            (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);
          if (workHours > 8) {
            overtime = workHours - 8;
          }
        }

        await prisma.attendanceRecord.upsert({
          where: {
            employeeId_date: {
              employeeId: employee.id,
              date: date
            }
          },
          update: {
            status,
            checkIn,
            checkOut,
            workHours,
            overtime
          },
          create: {
            employeeId: employee.id,
            date,
            status,
            checkIn,
            checkOut,
            workHours,
            overtime
          }
        });
      }
    }
    console.log('✅ Sample attendance records created');

    console.log('🎉 Database seeding completed successfully!');
    console.log('');
    console.log('Default Users Created:');
    console.log('📧 Admin: admin@factory.com / admin123');
    console.log('📧 Manager: manager@factory.com / manager123');
    console.log('');
    console.log('Sample Data Created:');
    console.log(`📦 ${createdPaperTypes.length} paper types`);
    console.log(`📊 ${inventoryData.length} inventory items`);
    console.log(`🏢 ${createdVendors.length} vendors`);
    console.log(`👥 ${createdCustomers.length} customers`);
    console.log(`👷 ${createdEmployees.length} employees`);
    console.log('📅 Current month attendance records');
  } catch (error) {
    console.error('❌ Error during seeding:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
