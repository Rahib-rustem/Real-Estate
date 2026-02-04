import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PersonalAccountTransaction, Customer, UserPackage, Package, TransactionStatus, TransactionType } from '@apartments/database';
import { NotificationService } from '../notifications/notification.service';

export interface InvoiceData {
  invoiceNumber: string;
  date: Date;
  customer: {
    name: string;
    email: string;
    phone?: string;
  };
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: string;
  status: 'paid' | 'pending' | 'refunded';
  notes?: string;
}

@Injectable()
export class InvoiceService {
  private readonly logger = new Logger(InvoiceService.name);

  constructor(
    @InjectRepository(PersonalAccountTransaction)
    private readonly transactionRepository: Repository<PersonalAccountTransaction>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    @InjectRepository(UserPackage)
    private readonly userPackageRepository: Repository<UserPackage>,
    @InjectRepository(Package)
    private readonly packageRepository: Repository<Package>,
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * Generate invoice data for a transaction
   */
  async generateInvoiceData(transactionId: string, userId: string): Promise<InvoiceData> {
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId },
      relations: ['user'],
    });

    if (!transaction) {
      throw new NotFoundException('Tranzaksiya tapılmadı');
    }

    // Verify user owns this transaction
    if (transaction.userId !== userId) {
      throw new BadRequestException('Bu tranzaksiyaya giriş hüququnuz yoxdur');
    }

    const customer = await this.customerRepository.findOne({
      where: { id: userId },
    });

    if (!customer) {
      throw new NotFoundException('İstifadəçi tapılmadı');
    }

    // Get customer profile data
    const profileData = customer.profileData || {};
    const customerName = profileData.firstName && profileData.lastName
      ? `${profileData.firstName} ${profileData.lastName}`
      : profileData.email || 'İstifadəçi';

    // Determine item description based on transaction type
    let description = 'Xidmət';
    if (transaction.description) {
      description = transaction.description;
    } else if (transaction.type === TransactionType.TOP_UP) {
      description = 'Balans artırılması';
    } else if (transaction.type === TransactionType.PURCHASE) {
      description = 'Paket alışı';
    } else if (transaction.type === TransactionType.REFUND) {
      description = 'Geri qaytarma';
    }

    // Get payment method from transaction or default
    const paymentMethod = transaction.paymentMethod || 'Bank kartı';

    // Invoice number format: INV-YYYYMMDD-XXXXX
    const dateStr = transaction.createdAt.toISOString().split('T')[0].replace(/-/g, '');
    const invoiceNumber = `INV-${dateStr}-${transaction.id.substring(0, 8).toUpperCase()}`;

    // Map transaction status to invoice status
    let status: 'paid' | 'pending' | 'refunded' = 'pending';
    if (transaction.status === TransactionStatus.COMPLETED) {
      status = 'paid';
    }
    if (transaction.type === TransactionType.REFUND) {
      status = 'refunded';
    }

    // Calculate amounts (assuming 0% VAT for Azerbaijan)
    const amount = Number(transaction.amount);
    const displayAmount = Math.abs(amount);

    return {
      invoiceNumber,
      date: transaction.createdAt,
      customer: {
        name: customerName,
        email: profileData.email || '',
        phone: customer.mobileNumber,
      },
      items: [
        {
          description,
          quantity: 1,
          unitPrice: displayAmount,
          total: displayAmount,
        },
      ],
      subtotal: displayAmount,
      tax: 0, // No VAT
      total: displayAmount,
      paymentMethod,
      status,
      notes: amount > 0 ? 'Balans artırılması' : 'Xərc',
    };
  }

  /**
   * Generate HTML invoice (can be converted to PDF by client or server)
   */
  async generateInvoiceHtml(transactionId: string, userId: string): Promise<string> {
    const data = await this.generateInvoiceData(transactionId, userId);

    const statusColors: Record<string, { bg: string; text: string }> = {
      paid: { bg: '#dcfce7', text: '#166534' },
      pending: { bg: '#fef3c7', text: '#92400e' },
      refunded: { bg: '#fee2e2', text: '#991b1b' },
    };

    const statusLabels: Record<string, string> = {
      paid: 'Ödənilib',
      pending: 'Gözləyir',
      refunded: 'Geri qaytarılıb',
    };

    const statusColor = statusColors[data.status];
    const statusLabel = statusLabels[data.status];

    const formattedDate = data.date.toLocaleDateString('az-AZ', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    return `
<!DOCTYPE html>
<html lang="az">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Qəbz ${data.invoiceNumber}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.6;
      color: #1f2937;
      background: #f9fafb;
      padding: 20px;
    }
    .invoice {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
      color: white;
      padding: 30px 40px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .logo {
      font-size: 28px;
      font-weight: bold;
    }
    .logo span {
      color: #93c5fd;
    }
    .invoice-info {
      text-align: right;
    }
    .invoice-number {
      font-size: 14px;
      opacity: 0.9;
    }
    .invoice-date {
      font-size: 14px;
      margin-top: 5px;
    }
    .status {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      margin-top: 10px;
      background: ${statusColor.bg};
      color: ${statusColor.text};
    }
    .body {
      padding: 40px;
    }
    .section {
      margin-bottom: 30px;
    }
    .section-title {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #6b7280;
      margin-bottom: 10px;
    }
    .customer-info {
      background: #f9fafb;
      padding: 20px;
      border-radius: 8px;
    }
    .customer-name {
      font-size: 18px;
      font-weight: 600;
      color: #1f2937;
    }
    .customer-contact {
      color: #6b7280;
      font-size: 14px;
      margin-top: 5px;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
    }
    .items-table th {
      text-align: left;
      padding: 12px;
      background: #f9fafb;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #6b7280;
      border-bottom: 2px solid #e5e7eb;
    }
    .items-table th:last-child {
      text-align: right;
    }
    .items-table td {
      padding: 16px 12px;
      border-bottom: 1px solid #e5e7eb;
    }
    .items-table td:last-child {
      text-align: right;
      font-weight: 600;
    }
    .totals {
      margin-top: 20px;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      width: 250px;
      padding: 8px 0;
    }
    .total-row.final {
      border-top: 2px solid #1f2937;
      margin-top: 10px;
      padding-top: 15px;
      font-size: 20px;
      font-weight: bold;
    }
    .total-label {
      color: #6b7280;
    }
    .total-value {
      font-weight: 600;
    }
    .footer {
      border-top: 1px solid #e5e7eb;
      padding: 20px 40px;
      background: #f9fafb;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .payment-method {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .payment-icon {
      width: 40px;
      height: 25px;
      background: #e5e7eb;
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      color: #6b7280;
    }
    .company-info {
      text-align: right;
      font-size: 12px;
      color: #9ca3af;
    }
    @media print {
      body {
        background: white;
        padding: 0;
      }
      .invoice {
        box-shadow: none;
        border-radius: 0;
      }
    }
  </style>
</head>
<body>
  <div class="invoice">
    <div class="header">
      <div>
        <div class="logo">Apartments<span>.az</span></div>
      </div>
      <div class="invoice-info">
        <div class="invoice-number">${data.invoiceNumber}</div>
        <div class="invoice-date">${formattedDate}</div>
        <div class="status">${statusLabel}</div>
      </div>
    </div>

    <div class="body">
      <div class="section">
        <div class="section-title">Müştəri məlumatları</div>
        <div class="customer-info">
          <div class="customer-name">${data.customer.name}</div>
          <div class="customer-contact">${data.customer.email}</div>
          ${data.customer.phone ? `<div class="customer-contact">${data.customer.phone}</div>` : ''}
        </div>
      </div>

      <div class="section">
        <div class="section-title">Xidmətlər</div>
        <table class="items-table">
          <thead>
            <tr>
              <th>Təsvir</th>
              <th>Miqdar</th>
              <th>Qiymət</th>
              <th>Cəm</th>
            </tr>
          </thead>
          <tbody>
            ${data.items
              .map(
                (item) => `
              <tr>
                <td>${item.description}</td>
                <td>${item.quantity}</td>
                <td>${item.unitPrice.toFixed(2)} AZN</td>
                <td>${item.total.toFixed(2)} AZN</td>
              </tr>
            `,
              )
              .join('')}
          </tbody>
        </table>

        <div class="totals">
          <div class="total-row">
            <span class="total-label">Ara cəm:</span>
            <span class="total-value">${data.subtotal.toFixed(2)} AZN</span>
          </div>
          <div class="total-row">
            <span class="total-label">ƏDV (0%):</span>
            <span class="total-value">${data.tax.toFixed(2)} AZN</span>
          </div>
          <div class="total-row final">
            <span class="total-label">Yekun:</span>
            <span class="total-value">${data.total.toFixed(2)} AZN</span>
          </div>
        </div>
      </div>
    </div>

    <div class="footer">
      <div class="payment-method">
        <div class="payment-icon">
          <svg width="16" height="12" viewBox="0 0 24 18" fill="currentColor">
            <rect x="0" y="0" width="24" height="18" rx="2" fill="#374151"/>
            <rect x="0" y="4" width="24" height="4" fill="#6b7280"/>
          </svg>
        </div>
        <div>
          <div style="font-size: 12px; color: #6b7280;">Ödəniş üsulu</div>
          <div style="font-weight: 600;">${data.paymentMethod}</div>
        </div>
      </div>
      <div class="company-info">
        <div>Apartments.az</div>
        <div>support@apartments.az</div>
        <div>Bakı, Azərbaycan</div>
      </div>
    </div>
  </div>
</body>
</html>
    `;
  }

  /**
   * Generate invoice for a package purchase
   */
  async generatePackageInvoiceData(userPackageId: string, userId: string): Promise<InvoiceData> {
    const userPackage = await this.userPackageRepository.findOne({
      where: { id: userPackageId, userId },
      relations: ['package'],
    });

    if (!userPackage) {
      throw new NotFoundException('Paket tapılmadı');
    }

    const customer = await this.customerRepository.findOne({
      where: { id: userId },
    });

    if (!customer) {
      throw new NotFoundException('İstifadəçi tapılmadı');
    }

    const profileData = customer.profileData || {};
    const customerName = profileData.firstName && profileData.lastName
      ? `${profileData.firstName} ${profileData.lastName}`
      : profileData.email || 'İstifadəçi';

    // Calculate duration and price
    const startDate = new Date(userPackage.startDate);
    const endDate = new Date(userPackage.endDate);
    const durationDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const durationMultiplier = durationDays / 30;
    const price = Number(userPackage.package?.price || 0) * durationMultiplier;

    // Invoice number format: PKG-YYYYMMDD-XXXXX
    const dateStr = userPackage.createdAt.toISOString().split('T')[0].replace(/-/g, '');
    const invoiceNumber = `PKG-${dateStr}-${userPackage.id.substring(0, 8).toUpperCase()}`;

    return {
      invoiceNumber,
      date: userPackage.createdAt,
      customer: {
        name: customerName,
        email: profileData.email || '',
        phone: customer.mobileNumber,
      },
      items: [
        {
          description: `${userPackage.package?.nameAz || 'Paket'} - ${durationDays} gün`,
          quantity: 1,
          unitPrice: price,
          total: price,
        },
      ],
      subtotal: price,
      tax: 0,
      total: price,
      paymentMethod: 'Şəxsi hesab',
      status: userPackage.status === 'active' || userPackage.status === 'expired' ? 'paid' : 'pending',
      notes: `Paket müddəti: ${durationDays} gün`,
    };
  }

  /**
   * Send invoice via email
   */
  async sendInvoiceEmail(transactionId: string, userId: string): Promise<void> {
    const invoiceHtml = await this.generateInvoiceHtml(transactionId, userId);
    const invoiceData = await this.generateInvoiceData(transactionId, userId);

    if (!invoiceData.customer.email) {
      throw new BadRequestException('Email ünvanı tapılmadı');
    }

    await this.notificationService.sendEmail({
      to: invoiceData.customer.email,
      subject: `Qəbz - ${invoiceData.invoiceNumber}`,
      body: `Hörmətli ${invoiceData.customer.name},

Tranzaksiyanız üçün qəbz əlavə olunub.

Qəbz nömrəsi: ${invoiceData.invoiceNumber}
Tarix: ${invoiceData.date.toLocaleDateString('az-AZ')}
Məbləğ: ${invoiceData.total.toFixed(2)} AZN
Status: ${invoiceData.status === 'paid' ? 'Ödənilib' : invoiceData.status === 'refunded' ? 'Geri qaytarılıb' : 'Gözləyir'}

Təşəkkürlər!`,
      html: invoiceHtml,
    });

    this.logger.log(`Invoice ${invoiceData.invoiceNumber} sent to ${invoiceData.customer.email}`);
  }

  /**
   * Get all invoices for a user
   */
  async getUserInvoices(userId: string): Promise<Array<{
    id: string;
    invoiceNumber: string;
    date: Date;
    amount: number;
    type: string;
    status: string;
  }>> {
    const transactions = await this.transactionRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 100,
    });

    return transactions.map((t) => {
      const dateStr = t.createdAt.toISOString().split('T')[0].replace(/-/g, '');
      return {
        id: t.id,
        invoiceNumber: `INV-${dateStr}-${t.id.substring(0, 8).toUpperCase()}`,
        date: t.createdAt,
        amount: Math.abs(Number(t.amount)),
        type: t.type,
        status: t.status,
      };
    });
  }
}
