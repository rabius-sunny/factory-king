import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import { format as formatDate } from 'date-fns';

export interface ReportData {
  title: string;
  headers: string[];
  rows: (string | number)[][];
  summary?: { [key: string]: string | number };
  dateRange?: {
    start: Date;
    end: Date;
  };
}

export class ReportGenerator {
  // Generate Excel report
  static generateExcel(data: ReportData): Buffer {
    const workbook = XLSX.utils.book_new();

    // Create main data worksheet
    const worksheetData: any[][] = [
      [data.title],
      [],
      ...(!data.dateRange
        ? []
        : [
            [
              `Report Period: ${formatDate(
                data.dateRange.start,
                'dd/MM/yyyy'
              )} - ${formatDate(data.dateRange.end, 'dd/MM/yyyy')}`
            ],
            []
          ]),
      data.headers,
      ...data.rows
    ];

    // Add summary if provided
    if (data.summary) {
      worksheetData.push(
        [],
        ['Summary'],
        ...Object.entries(data.summary).map(([key, value]) => [key, value])
      );
    }

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    // Style the header row
    const headerRowIndex = worksheetData.findIndex(
      (row) =>
        Array.isArray(row) &&
        row.length === data.headers.length &&
        row.every((cell, i) => cell === data.headers[i])
    );

    if (headerRowIndex !== -1) {
      const headerRange = XLSX.utils.encode_range({
        s: { c: 0, r: headerRowIndex },
        e: { c: data.headers.length - 1, r: headerRowIndex }
      });

      if (!worksheet['!merges']) worksheet['!merges'] = [];
      // Add styling would require additional libraries
    }

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');

    return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  // Generate PDF report
  static generatePDF(data: ReportData): Buffer {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    let yPosition = 20;

    // Title
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(data.title, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 20;

    // Date range
    if (data.dateRange) {
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      const dateText = `Report Period: ${formatDate(
        data.dateRange.start,
        'dd/MM/yyyy'
      )} - ${formatDate(data.dateRange.end, 'dd/MM/yyyy')}`;
      doc.text(dateText, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 15;
    }

    // Table headers
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    const colWidth = (pageWidth - 40) / data.headers.length;

    data.headers.forEach((header, index) => {
      doc.text(header, 20 + index * colWidth, yPosition);
    });
    yPosition += 5;

    // Draw line under headers
    doc.line(20, yPosition, pageWidth - 20, yPosition);
    yPosition += 10;

    // Table rows
    doc.setFont('helvetica', 'normal');
    data.rows.forEach((row) => {
      // Check if we need a new page
      if (yPosition > pageHeight - 30) {
        doc.addPage();
        yPosition = 20;
      }

      row.forEach((cell, index) => {
        doc.text(String(cell), 20 + index * colWidth, yPosition);
      });
      yPosition += 10;
    });

    // Summary
    if (data.summary && Object.keys(data.summary).length > 0) {
      yPosition += 10;

      // Check if we need a new page for summary
      if (yPosition > pageHeight - 50) {
        doc.addPage();
        yPosition = 20;
      }

      doc.setFont('helvetica', 'bold');
      doc.text('Summary:', 20, yPosition);
      yPosition += 10;

      doc.setFont('helvetica', 'normal');
      Object.entries(data.summary).forEach(([key, value]) => {
        doc.text(`${key}: ${value}`, 20, yPosition);
        yPosition += 8;
      });
    }

    // Footer
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.text(
        `Generated on ${formatDate(
          new Date(),
          'dd/MM/yyyy HH:mm'
        )} - Page ${i} of ${pageCount}`,
        pageWidth / 2,
        pageHeight - 10,
        { align: 'center' }
      );
    }

    return Buffer.from(doc.output('arraybuffer'));
  }

  // Generate CSV report
  static generateCSV(data: ReportData): string {
    const csvRows: string[] = [];

    // Title
    csvRows.push(`"${data.title}"`);
    csvRows.push('');

    // Date range
    if (data.dateRange) {
      csvRows.push(
        `"Report Period: ${formatDate(
          data.dateRange.start,
          'dd/MM/yyyy'
        )} - ${formatDate(data.dateRange.end, 'dd/MM/yyyy')}"`
      );
      csvRows.push('');
    }

    // Headers
    csvRows.push(data.headers.map((header) => `"${header}"`).join(','));

    // Rows
    data.rows.forEach((row) => {
      csvRows.push(row.map((cell) => `"${cell}"`).join(','));
    });

    // Summary
    if (data.summary) {
      csvRows.push('');
      csvRows.push('"Summary"');
      Object.entries(data.summary).forEach(([key, value]) => {
        csvRows.push(`"${key}","${value}"`);
      });
    }

    return csvRows.join('\n');
  }
}

// Specific report generators
export class InventoryReportGenerator {
  static async generateInventoryReport(
    inventoryData: Array<{
      paperType: string;
      size: string;
      currentStock: number;
      minStockLevel: number;
      unitCost: number;
      totalValue: number;
      location?: string;
    }>,
    format: 'excel' | 'pdf' | 'csv' = 'excel'
  ): Promise<Buffer | string> {
    const totalItems = inventoryData.length;
    const totalValue = inventoryData.reduce(
      (sum, item) => sum + item.totalValue,
      0
    );
    const lowStockItems = inventoryData.filter(
      (item) => item.currentStock <= item.minStockLevel
    ).length;

    const reportData: ReportData = {
      title: 'Inventory Report',
      headers: [
        'Paper Type',
        'Size',
        'Current Stock (kg)',
        'Min Stock Level (kg)',
        'Unit Cost (₹)',
        'Total Value (₹)',
        'Location'
      ],
      rows: inventoryData.map((item) => [
        item.paperType,
        item.size,
        item.currentStock,
        item.minStockLevel,
        item.unitCost.toFixed(2),
        item.totalValue.toFixed(2),
        item.location || 'N/A'
      ]),
      summary: {
        'Total Items': totalItems,
        'Total Inventory Value': `₹${totalValue.toFixed(2)}`,
        'Low Stock Items': lowStockItems
      },
      dateRange: {
        start: new Date(),
        end: new Date()
      }
    };

    switch (format) {
      case 'pdf':
        return ReportGenerator.generatePDF(reportData);
      case 'csv':
        return ReportGenerator.generateCSV(reportData);
      default:
        return ReportGenerator.generateExcel(reportData);
    }
  }
}

export class SalesReportGenerator {
  static async generateSalesReport(
    salesData: Array<{
      invoiceNumber: string;
      customerName: string;
      saleDate: Date;
      totalAmount: number;
      paymentStatus: string;
      deliveryStatus: string;
    }>,
    startDate: Date,
    endDate: Date,
    format: 'excel' | 'pdf' | 'csv' = 'excel'
  ): Promise<Buffer | string> {
    const totalSales = salesData.reduce(
      (sum, sale) => sum + sale.totalAmount,
      0
    );
    const paidSales = salesData.filter(
      (sale) => sale.paymentStatus === 'PAID'
    ).length;
    const pendingSales = salesData.filter(
      (sale) => sale.paymentStatus === 'PENDING'
    ).length;

    const reportData: ReportData = {
      title: 'Sales Report',
      headers: [
        'Invoice Number',
        'Customer',
        'Sale Date',
        'Amount (₹)',
        'Payment Status',
        'Delivery Status'
      ],
      rows: salesData.map((sale) => [
        sale.invoiceNumber,
        sale.customerName,
        formatDate(sale.saleDate, 'dd/MM/yyyy'),
        sale.totalAmount.toFixed(2),
        sale.paymentStatus,
        sale.deliveryStatus
      ]),
      summary: {
        'Total Sales': salesData.length,
        'Total Amount': `₹${totalSales.toFixed(2)}`,
        'Paid Invoices': paidSales,
        'Pending Payments': pendingSales
      },
      dateRange: {
        start: startDate,
        end: endDate
      }
    };

    switch (format) {
      case 'pdf':
        return ReportGenerator.generatePDF(reportData);
      case 'csv':
        return ReportGenerator.generateCSV(reportData);
      default:
        return ReportGenerator.generateExcel(reportData);
    }
  }
}

export class PurchaseReportGenerator {
  static async generatePurchaseReport(
    purchaseData: Array<{
      invoiceNumber: string;
      vendorName: string;
      purchaseDate: Date;
      totalAmount: number;
      paymentStatus: string;
    }>,
    startDate: Date,
    endDate: Date,
    format: 'excel' | 'pdf' | 'csv' = 'excel'
  ): Promise<Buffer | string> {
    const totalPurchases = purchaseData.reduce(
      (sum, purchase) => sum + purchase.totalAmount,
      0
    );
    const paidPurchases = purchaseData.filter(
      (purchase) => purchase.paymentStatus === 'PAID'
    ).length;
    const pendingPurchases = purchaseData.filter(
      (purchase) => purchase.paymentStatus === 'PENDING'
    ).length;

    const reportData: ReportData = {
      title: 'Purchase Report',
      headers: [
        'Invoice Number',
        'Vendor',
        'Purchase Date',
        'Amount (₹)',
        'Payment Status'
      ],
      rows: purchaseData.map((purchase) => [
        purchase.invoiceNumber || 'N/A',
        purchase.vendorName,
        formatDate(purchase.purchaseDate, 'dd/MM/yyyy'),
        purchase.totalAmount.toFixed(2),
        purchase.paymentStatus
      ]),
      summary: {
        'Total Purchases': purchaseData.length,
        'Total Amount': `₹${totalPurchases.toFixed(2)}`,
        'Paid Invoices': paidPurchases,
        'Pending Payments': pendingPurchases
      },
      dateRange: {
        start: startDate,
        end: endDate
      }
    };

    switch (format) {
      case 'pdf':
        return ReportGenerator.generatePDF(reportData);
      case 'csv':
        return ReportGenerator.generateCSV(reportData);
      default:
        return ReportGenerator.generateExcel(reportData);
    }
  }
}

export class AttendanceReportGenerator {
  static async generateAttendanceReport(
    attendanceData: Array<{
      employeeName: string;
      employeeId: string;
      date: Date;
      status: string;
      workHours: number;
      overtime: number;
    }>,
    startDate: Date,
    endDate: Date,
    format: 'excel' | 'pdf' | 'csv' = 'excel'
  ): Promise<Buffer | string> {
    const totalDays = attendanceData.length;
    const presentDays = attendanceData.filter(
      (record) => record.status === 'PRESENT'
    ).length;
    const absentDays = attendanceData.filter(
      (record) => record.status === 'ABSENT'
    ).length;
    const totalWorkHours = attendanceData.reduce(
      (sum, record) => sum + (record.workHours || 0),
      0
    );
    const totalOvertime = attendanceData.reduce(
      (sum, record) => sum + (record.overtime || 0),
      0
    );

    const reportData: ReportData = {
      title: 'Attendance Report',
      headers: [
        'Employee Name',
        'Employee ID',
        'Date',
        'Status',
        'Work Hours',
        'Overtime'
      ],
      rows: attendanceData.map((record) => [
        record.employeeName,
        record.employeeId,
        formatDate(record.date, 'dd/MM/yyyy'),
        record.status,
        record.workHours?.toFixed(1) || '0.0',
        record.overtime?.toFixed(1) || '0.0'
      ]),
      summary: {
        'Total Records': totalDays,
        'Present Days': presentDays,
        'Absent Days': absentDays,
        'Total Work Hours': totalWorkHours.toFixed(1),
        'Total Overtime': totalOvertime.toFixed(1)
      },
      dateRange: {
        start: startDate,
        end: endDate
      }
    };

    switch (format) {
      case 'pdf':
        return ReportGenerator.generatePDF(reportData);
      case 'csv':
        return ReportGenerator.generateCSV(reportData);
      default:
        return ReportGenerator.generateExcel(reportData);
    }
  }
}
