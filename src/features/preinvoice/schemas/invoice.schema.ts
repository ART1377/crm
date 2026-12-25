import { z } from 'zod';
import { MAX_VISIBLE_ITEMS, TAX_RATE } from '../constants/defaults';
import type {
  SavedCompany,
  SavedInvoice,
  SavedInvoiceTemplate,
  SavedProduct,
} from '../types/preinvoice';

const MAX_RIAL = 999_999_999_999;
const text = (max: number, min = 0, requiredMessage = 'این فیلد الزامی است.') => {
  const base = z.string().trim().max(max, 'متن طولانی‌تر از حد مجاز است.');
  const lengthChecked = min > 0 ? base.min(min, requiredMessage) : base;

  return lengthChecked.refine(
    (value) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/.test(value),
    { message: 'متن شامل نویسه نامعتبر است.' }
  );
};

export const partySchema = z.object({
  name: text(50, 1, 'نام شخص یا شرکت را وارد کنید.'),
  economicNumber: text(20),
  registrationNumber: text(12),
  postalCode: text(12),
  nationalId: text(20),
  address: text(120),
  phone: text(20),
});

const itemSchema = z
  .object({
    id: z.string().min(1).max(80),
    code: text(16),
    description: text(40, 1, 'شرح کالا یا خدمات را وارد کنید.'),
    quantity: z.number().finite().positive().max(1_000_000),
    unit: text(12),
    unitPrice: z.number().int().min(0).max(MAX_RIAL),
    discount: z.number().int().min(0).max(MAX_RIAL),
  })
  .superRefine((item, context) => {
    const gross = item.quantity * item.unitPrice;

    if (gross > MAX_RIAL || !Number.isSafeInteger(Math.round(gross))) {
      context.addIssue({
        code: 'custom',
        path: ['unitPrice'],
        message: 'مبلغ کل هر ردیف از محدوده قابل نمایش و محاسبه قالب اصلی بیشتر است.',
      });
    }

    if (item.discount > gross) {
      context.addIssue({
        code: 'custom',
        path: ['discount'],
        message: 'تخفیف نمی‌تواند از مبلغ کل این ردیف بیشتر باشد.',
      });
    }
  });

export const savedCompanySchema = z.object({
  id: z.string().min(1).max(80),
  role: z.enum(['seller', 'buyer', 'both']),
  details: partySchema,
}) satisfies z.ZodType<SavedCompany>;

export const savedCompaniesSchema = z.array(savedCompanySchema);

export const invoiceDraftSchema = z
  .object({
    invoiceNumber: text(20),
    issueDate: text(10, 10, 'تاریخ صدور را انتخاب کنید.').regex(
      /^\d{4}\/\d{2}\/\d{2}$/,
      'تاریخ باید به شکل سال/ماه/روز باشد.'
    ),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    outputTemplate: z
      .enum(['original', 'classic', 'modern', 'minimal'])
      .default('original')
      .transform(() => 'original' as const),
    seller: partySchema,
    buyer: partySchema,
    items: z.array(itemSchema).min(1).max(MAX_VISIBLE_ITEMS),
    notes: text(70),
    paymentCondition: z.enum(['unspecified', 'cash', 'non-cash']),
  })
  .superRefine((draft, context) => {
    const grossTotal = draft.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const discountTotal = draft.items.reduce((sum, item) => sum + item.discount, 0);
    const netTotal = grossTotal - discountTotal;
    const taxTotal = netTotal * TAX_RATE;
    const total = netTotal + taxTotal;

    if (
      grossTotal > MAX_RIAL ||
      netTotal < 0 ||
      total > MAX_RIAL ||
      !Number.isSafeInteger(Math.round(grossTotal)) ||
      !Number.isSafeInteger(Math.round(discountTotal)) ||
      !Number.isSafeInteger(Math.round(total))
    ) {
      context.addIssue({
        code: 'custom',
        path: ['items'],
        message: 'مجموع پیش‌فاکتور از محدوده قابل نمایش و محاسبه قالب اصلی بیشتر است.',
      });
    }
  });

export type ValidatedInvoiceDraft = z.infer<typeof invoiceDraftSchema>;

export const savedInvoiceSchema = z.object({
  id: z.string().min(1).max(80),
  customerName: z.string().trim().min(1).max(80),
  draft: invoiceDraftSchema,
  leadId: z.string().max(80).nullable().optional(),
  isConvertedToInvoice: z.boolean().optional(),
  createdAt: z.string().min(1).max(40),
  updatedAt: z.string().min(1).max(40),
}) satisfies z.ZodType<SavedInvoice>;

export const savedInvoicesSchema = z.array(savedInvoiceSchema).max(1000);

export const savedProductSchema = z.object({
  id: z.string().min(1).max(80),
  title: text(80, 1, 'نام کالا یا خدمت را وارد کنید.'),
  code: text(16),
  unit: text(20),
  kind: z.enum(['goods', 'service']),
  createdAt: z.string().min(1).max(40),
  updatedAt: z.string().min(1).max(40),
}) satisfies z.ZodType<SavedProduct>;

export const savedProductsSchema = z.array(savedProductSchema).max(5000);

export const savedInvoiceTemplateSchema = z.object({
  id: z.string().min(1).max(80),
  name: text(60, 1, 'نام الگو را وارد کنید.'),
  draft: invoiceDraftSchema,
  createdAt: z.string().min(1).max(40),
  updatedAt: z.string().min(1).max(40),
}) satisfies z.ZodType<SavedInvoiceTemplate>;

export const savedInvoiceTemplatesSchema = z.array(savedInvoiceTemplateSchema).max(200);
