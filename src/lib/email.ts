import nodemailer from 'nodemailer';

interface EmailConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

interface EmailOptions {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  attachments?: {
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }[];
}

class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private config: EmailConfig;

  constructor() {
    this.config = {
      host: process.env.SMTP_HOST || 'localhost',
      port: parseInt(process.env.SMTP_PORT || '587'),
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
      from: process.env.SMTP_FROM || 'noreply@factory.com'
    };

    this.initializeTransporter();
  }

  private initializeTransporter() {
    try {
      this.transporter = nodemailer.createTransport({
        host: this.config.host,
        port: this.config.port,
        secure: this.config.port === 465, // true for 465, false for other ports
        auth: {
          user: this.config.user,
          pass: this.config.pass
        },
        tls: {
          rejectUnauthorized: false
        }
      });
    } catch (error) {
      console.error('Failed to initialize email transporter:', error);
    }
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    if (!this.transporter) {
      console.error('Email transporter not initialized');
      return false;
    }

    try {
      const mailOptions = {
        from: this.config.from,
        to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
        attachments: options.attachments
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('Email sent successfully:', info.messageId);
      return true;
    } catch (error) {
      console.error('Failed to send email:', error);
      return false;
    }
  }

  async sendLowStockAlert(
    emails: string[],
    items: Array<{
      paperType: string;
      size: string;
      currentStock: number;
      minStockLevel: number;
    }>
  ): Promise<boolean> {
    const itemsList = items
      .map(
        (item) =>
          `- ${item.paperType} (${item.size}): ${item.currentStock}kg (Min: ${item.minStockLevel}kg)`
      )
      .join('\n');

    const html = `
      <h2>Low Stock Alert - Factory Management System</h2>
      <p>The following items are running low on stock:</p>
      <ul>
        ${items
          .map(
            (item) =>
              `<li><strong>${item.paperType} (${item.size})</strong>: ${item.currentStock}kg (Minimum: ${item.minStockLevel}kg)</li>`
          )
          .join('')}
      </ul>
      <p>Please arrange for restocking as soon as possible.</p>
      <p><small>This is an automated alert from the Factory Management System.</small></p>
    `;

    return this.sendEmail({
      to: emails,
      subject: `Low Stock Alert - ${items.length} items need restocking`,
      text: `Low Stock Alert\n\nThe following items are running low on stock:\n${itemsList}\n\nPlease arrange for restocking as soon as possible.`,
      html
    });
  }

  async sendPaymentReminder(
    email: string,
    customerName: string,
    invoiceNumber: string,
    amount: number,
    dueDate: Date
  ): Promise<boolean> {
    const html = `
      <h2>Payment Reminder - Factory Management System</h2>
      <p>Dear ${customerName},</p>
      <p>This is a friendly reminder that payment for the following invoice is due:</p>
      <ul>
        <li><strong>Invoice Number:</strong> ${invoiceNumber}</li>
        <li><strong>Amount:</strong> ₹${amount.toFixed(2)}</li>
        <li><strong>Due Date:</strong> ${dueDate.toLocaleDateString()}</li>
      </ul>
      <p>Please arrange for payment at your earliest convenience.</p>
      <p>Thank you for your business!</p>
      <p><small>This is an automated reminder from the Factory Management System.</small></p>
    `;

    return this.sendEmail({
      to: email,
      subject: `Payment Reminder - Invoice ${invoiceNumber}`,
      text: `Payment Reminder\n\nDear ${customerName},\n\nThis is a reminder that payment for Invoice ${invoiceNumber} (Amount: ₹${amount.toFixed(
        2
      )}) is due on ${dueDate.toLocaleDateString()}.\n\nPlease arrange for payment at your earliest convenience.\n\nThank you!`,
      html
    });
  }

  async sendSalarySlip(
    email: string,
    employeeName: string,
    month: string,
    year: number,
    salaryDetails: {
      basicSalary: number;
      overtime: number;
      deductions: number;
      netSalary: number;
    }
  ): Promise<boolean> {
    const html = `
      <h2>Salary Slip - ${month} ${year}</h2>
      <p>Dear ${employeeName},</p>
      <p>Please find your salary details for ${month} ${year} below:</p>
      <table border="1" style="border-collapse: collapse; width: 100%;">
        <tr>
          <td><strong>Basic Salary</strong></td>
          <td>₹${salaryDetails.basicSalary.toFixed(2)}</td>
        </tr>
        <tr>
          <td><strong>Overtime</strong></td>
          <td>₹${salaryDetails.overtime.toFixed(2)}</td>
        </tr>
        <tr>
          <td><strong>Deductions</strong></td>
          <td>₹${salaryDetails.deductions.toFixed(2)}</td>
        </tr>
        <tr>
          <td><strong>Net Salary</strong></td>
          <td><strong>₹${salaryDetails.netSalary.toFixed(2)}</strong></td>
        </tr>
      </table>
      <p><small>This is an automated email from the Factory Management System.</small></p>
    `;

    return this.sendEmail({
      to: email,
      subject: `Salary Slip - ${month} ${year}`,
      html
    });
  }

  async sendInvoice(
    email: string,
    customerName: string,
    invoiceData: {
      invoiceNumber: string;
      date: Date;
      items: Array<{
        description: string;
        quantity: number;
        unitPrice: number;
        total: number;
      }>;
      subtotal: number;
      tax: number;
      total: number;
    },
    pdfBuffer?: Buffer
  ): Promise<boolean> {
    const itemsHtml = invoiceData.items
      .map(
        (item) => `
        <tr>
          <td>${item.description}</td>
          <td>${item.quantity}kg</td>
          <td>₹${item.unitPrice.toFixed(2)}</td>
          <td>₹${item.total.toFixed(2)}</td>
        </tr>
      `
      )
      .join('');

    const html = `
      <h2>Invoice - ${invoiceData.invoiceNumber}</h2>
      <p>Dear ${customerName},</p>
      <p>Thank you for your business! Please find your invoice details below:</p>
      <p><strong>Invoice Number:</strong> ${invoiceData.invoiceNumber}<br>
      <strong>Date:</strong> ${invoiceData.date.toLocaleDateString()}</p>
      
      <table border="1" style="border-collapse: collapse; width: 100%;">
        <thead>
          <tr>
            <th>Description</th>
            <th>Quantity</th>
            <th>Unit Price</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>
      
      <table style="width: 100%; margin-top: 20px;">
        <tr>
          <td style="text-align: right;"><strong>Subtotal: ₹${invoiceData.subtotal.toFixed(
            2
          )}</strong></td>
        </tr>
        <tr>
          <td style="text-align: right;"><strong>Tax: ₹${invoiceData.tax.toFixed(
            2
          )}</strong></td>
        </tr>
        <tr>
          <td style="text-align: right;"><strong>Total: ₹${invoiceData.total.toFixed(
            2
          )}</strong></td>
        </tr>
      </table>
      
      <p>Payment terms: Net 30 days</p>
      <p>Thank you for choosing our services!</p>
    `;

    const attachments = pdfBuffer
      ? [
          {
            filename: `invoice-${invoiceData.invoiceNumber}.pdf`,
            content: pdfBuffer,
            contentType: 'application/pdf'
          }
        ]
      : undefined;

    return this.sendEmail({
      to: email,
      subject: `Invoice ${invoiceData.invoiceNumber}`,
      html,
      attachments
    });
  }

  async testConnection(): Promise<boolean> {
    if (!this.transporter) {
      return false;
    }

    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      console.error('Email connection test failed:', error);
      return false;
    }
  }
}

export const emailService = new EmailService();
