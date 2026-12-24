import { z } from 'zod';

const amount = z
  .number({ error: 'مبلغ باید عددی باشد.' })
  .finite()
  .min(0)
  .max(9_000_000_000_000_000);
const percent = z.number({ error: 'درصد باید عددی باشد.' }).finite().min(0).max(100);

export const commissionInvoiceInputSchema = z
  .object({
    performingCompany: z
      .string()
      .trim()
      .min(1, 'نام شرکتی که با آن کار کردید را وارد کنید.')
      .max(120),
    clientCompany: z.string().trim().min(1, 'نام شرکت طرف قرارداد را وارد کنید.').max(120),
    invoiceDate: z.string().trim().max(10).optional().default(''),
    currency: z.enum(['TOMAN', 'RIAL']).default('TOMAN'),
    amountBeforeVat: amount.refine(
      (value) => value > 0,
      'مبلغ قبل از ارزش افزوده باید بیشتر از صفر باشد.'
    ),
    amountAfterVat: amount.refine(
      (value) => value > 0,
      'مبلغ بعد از ارزش افزوده باید بیشتر از صفر باشد.'
    ),
    totalCommissionPercent: percent,
    companyCommissionPercent: percent.default(1.2),
    totalCommissionAmount: amount.int(),
    companyCommissionAmount: amount.int(),
    ourCommissionAmount: amount.int(),
    notes: z.string().trim().max(2000).optional().default(''),
  })
  .superRefine((value, context) => {
    if (value.totalCommissionAmount !== value.companyCommissionAmount + value.ourCommissionAmount) {
      context.addIssue({
        code: 'custom',
        path: ['ourCommissionAmount'],
        message: 'مجموع کمیسیون باید دقیقاً برابر مجموع سهم شرکت و سهم ما باشد.',
      });
    }
    if (value.companyCommissionAmount > value.totalCommissionAmount) {
      context.addIssue({
        code: 'custom',
        path: ['companyCommissionAmount'],
        message: 'مبلغ سهم شرکت نمی‌تواند از مجموع کمیسیون بیشتر باشد.',
      });
    }
    if (value.totalCommissionAmount > value.amountBeforeVat) {
      context.addIssue({
        code: 'custom',
        path: ['totalCommissionAmount'],
        message: 'مجموع کمیسیون نمی‌تواند از مبلغ پایه فاکتور بیشتر باشد.',
      });
    }
  });

export type CommissionInvoiceInput = z.infer<typeof commissionInvoiceInputSchema>;

export interface CommissionInvoiceRecord extends Omit<
  CommissionInvoiceInput,
  | 'amountBeforeVat'
  | 'amountAfterVat'
  | 'totalCommissionAmount'
  | 'companyCommissionAmount'
  | 'ourCommissionAmount'
> {
  id: string;
  amountBeforeVat: string;
  amountAfterVat: string;
  leadId: string | null;
  leadBusinessName: string;
  ourCommissionPercent: number;
  totalCommissionAmount: string;
  companyCommissionAmount: string;
  ourCommissionAmount: string;
  createdAt: string;
  updatedAt: string;
}
