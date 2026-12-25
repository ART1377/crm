import { Prisma, PrismaClient } from '@prisma/client';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function loadDatabaseUrlFromEnvFile() {
  if (process.env.DATABASE_URL) return;
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, 'utf8');
  const line = content.split(/\r?\n/).find((entry) => /^\s*DATABASE_URL\s*=/.test(entry));
  if (!line) return;
  const value = line.slice(line.indexOf('=') + 1).trim();
  process.env.DATABASE_URL = value.replace(/^(['"])(.*)\1$/, '$2');
}

loadDatabaseUrlFromEnvFile();

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL پیدا نشد. فایل .env پروژه را بررسی کن.');
}

const inputPath = resolve(process.cwd(), 'data/historical-preinvoices.json');
const payload = JSON.parse(readFileSync(inputPath, 'utf8'));
const apply = process.argv.includes('--apply');
const prisma = new PrismaClient();

function digits(value) {
  return String(value ?? '')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

function normalize(value) {
  return digits(value)
    .normalize('NFKC')
    .toLocaleLowerCase('fa-IR')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200e\u200f\sـ]/g, '')
    .replace(/\p{M}/gu, '');
}

function normalizeUnit(value) {
  return digits(value)
    .normalize('NFKC')
    .toLocaleLowerCase('fa-IR')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200e\u200fـ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\p{M}/gu, '');
}

function roleUnion(existing, incoming) {
  if (!existing) return incoming;
  if (existing === incoming) return existing;
  if (existing === 'both' || incoming === 'both') return 'both';
  return 'both';
}

function decimal(value) {
  return new Prisma.Decimal(String(value));
}

function getTotals(draft) {
  const gross = draft.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const discount = draft.items.reduce((sum, item) => sum + item.discount, 0);
  const net = gross - discount;
  const tax = Math.round(net * 0.1);
  return {
    gross: Math.round(gross),
    discount: Math.round(discount),
    net: Math.round(net),
    tax,
    total: Math.round(net + tax),
  };
}

function validatePayload() {
  const errors = [];
  if (payload.invoices?.length !== 7) errors.push('تعداد اسناد باید ۷ باشد.');
  if (payload.companies?.length !== 10) errors.push('تعداد شرکت‌های یکتا باید ۱۰ باشد.');
  if (payload.products?.length !== 18) errors.push('تعداد کالاهای یکتا باید ۱۸ باشد.');
  if (payload.templates?.length !== 7) errors.push('تعداد الگوها باید ۷ باشد.');

  for (const invoice of payload.invoices ?? []) {
    const draft = invoice.draft;
    if (!/^\d{4}\/\d{2}\/\d{2}$/.test(draft.issueDate)) {
      errors.push(`تاریخ صفحه ${invoice.sourcePage} معتبر نیست.`);
    }
    if (draft.items.length < 1 || draft.items.length > 10) {
      errors.push(`تعداد اقلام صفحه ${invoice.sourcePage} خارج از محدوده است.`);
    }
    for (const item of draft.items) {
      if (!Number.isFinite(item.quantity) || item.quantity <= 0 || item.quantity > 1_000_000) {
        errors.push(`تعداد کالا در صفحه ${invoice.sourcePage} معتبر نیست: ${item.description}`);
      }
      if (
        !Number.isSafeInteger(item.unitPrice) ||
        item.unitPrice < 0 ||
        item.unitPrice > 999_999_999_999
      ) {
        errors.push(`مبلغ واحد در صفحه ${invoice.sourcePage} معتبر نیست: ${item.description}`);
      }
      if (item.code.length > 16 || item.description.length > 40 || item.unit.length > 12) {
        errors.push(`طول کد/شرح/واحد در صفحه ${invoice.sourcePage} از محدودیت فرم بیشتر است.`);
      }
    }
    const totals = getTotals(draft);
    for (const key of ['gross', 'discount', 'net', 'tax', 'total']) {
      if (totals[key] !== invoice.expectedTotals[key]) {
        errors.push(`جمع ${key} در صفحه ${invoice.sourcePage} با PDF تطبیق ندارد.`);
      }
    }
    if (totals.total > 999_999_999_999) {
      errors.push(`جمع صفحه ${invoice.sourcePage} از سقف قالب بیشتر است.`);
    }
    for (const partyName of ['seller', 'buyer']) {
      const details = draft[partyName];
      if (details.name.length > 50 || details.address.length > 120) {
        errors.push(
          `نام یا نشانی ${partyName} در صفحه ${invoice.sourcePage} از سقف فرم بیشتر است.`
        );
      }
    }
  }
  if (errors.length) throw new Error(`اعتبارسنجی داده‌ها ناموفق بود:\n- ${errors.join('\n- ')}`);
}

async function run() {
  validatePayload();
  const [companyCount, productCount, unitCount, templateCount, invoiceCount] = await Promise.all([
    prisma.preInvoiceCompany.count(),
    prisma.preInvoiceProduct.count(),
    prisma.preInvoiceUnit.count(),
    prisma.preInvoiceTemplate.count(),
    prisma.preInvoice.count(),
  ]);

  const codeGroups = new Map();
  for (const product of payload.products) {
    if (!product.code) continue;
    const list = codeGroups.get(product.code) ?? [];
    list.push(product.title);
    codeGroups.set(product.code, list);
  }
  const codeConflicts = [...codeGroups.entries()].filter(([, titles]) => new Set(titles).size > 1);

  console.log(`حالت اجرا: ${apply ? 'اعمال تغییرات' : 'پیش‌نمایش (بدون نوشتن در دیتابیس)'}`);
  console.log(`فایل منبع: ${payload.sourceFile}`);
  console.log(`پیش‌فاکتورها: ${payload.invoices.length}`);
  console.log(`شرکت‌های یکتا: ${payload.companies.length}`);
  console.log(`کالاهای یکتا: ${payload.products.length}`);
  console.log(`واحدهای پیشنهادی (شامل واحدهای پیش‌فرض): ${payload.units.length}`);
  console.log(`الگوها: ${payload.templates.length}`);
  console.log('همه اسناد بدون Lead و با وضعیت اولیه «پیش‌فاکتور» ثبت می‌شوند.');
  console.log(
    `وضعیت فعلی دیتابیس: ${invoiceCount} پیش‌فاکتور، ${companyCount} شرکت، ${productCount} کالا، ${unitCount} واحد، ${templateCount} الگو.`
  );

  if (codeConflicts.length) {
    console.log('\nهشدار کدهای کالای تکراری در منبع:');
    for (const [code, titles] of codeConflicts)
      console.log(`- ${code}: ${[...new Set(titles)].join(' / ')}`);
  }

  if (!apply) {
    console.log('\nهیچ داده‌ای تغییر نکرد. برای ثبت واقعی، دستور را با --apply اجرا کن.');
    return;
  }

  const now = new Date();
  const counts = await prisma.$transaction(
    async (tx) => {
      let companiesUpserted = 0;
      let productsUpserted = 0;
      let unitsUpserted = 0;
      let templatesUpserted = 0;
      let invoicesUpserted = 0;

      // Companies: match by national ID, economic number, normalized key, then exact name.
      for (const company of payload.companies) {
        const details = company.details;
        const or = [];
        if (details.nationalId) or.push({ nationalId: details.nationalId });
        if (details.economicNumber) or.push({ economicNumber: details.economicNumber });
        if (details.nationalId) or.push({ normalizedKey: normalize(details.nationalId) });
        if (details.economicNumber) or.push({ normalizedKey: normalize(details.economicNumber) });
        or.push({ name: details.name });
        const existing = await tx.preInvoiceCompany.findFirst({
          where: { OR: or },
          orderBy: { createdAt: 'asc' },
        });
        const previous =
          existing?.details && typeof existing.details === 'object' ? existing.details : {};
        const merged = { ...previous };
        for (const key of [
          'name',
          'economicNumber',
          'registrationNumber',
          'postalCode',
          'nationalId',
          'address',
          'phone',
        ]) {
          if (String(details[key] ?? '').trim()) merged[key] = details[key].trim();
          else if (merged[key] === undefined) merged[key] = '';
        }
        const id = existing?.id ?? company.id;
        const role = roleUnion(existing?.role, company.role);
        await tx.preInvoiceCompany.upsert({
          where: { id },
          create: {
            id,
            role,
            name: merged.name,
            nationalId: merged.nationalId,
            economicNumber: merged.economicNumber,
            normalizedKey: normalize(merged.nationalId || merged.economicNumber || merged.name),
            details: merged,
          },
          update: {
            role,
            name: merged.name,
            nationalId: merged.nationalId,
            economicNumber: merged.economicNumber,
            normalizedKey: normalize(merged.nationalId || merged.economicNumber || merged.name),
            details: merged,
            updatedAt: now,
          },
        });
        companiesUpserted += 1;
      }

      // Units: add only missing normalized units; do not delete or rename user data.
      const currentUnits = await tx.preInvoiceUnit.findMany();
      const knownUnits = new Set(currentUnits.map((unit) => normalizeUnit(unit.value)));
      for (const unit of payload.units) {
        const key = normalizeUnit(unit.value);
        if (!key || knownUnits.has(key)) continue;
        await tx.preInvoiceUnit.create({
          data: { id: unit.id, value: unit.value, normalizedValue: key },
        });
        knownUnits.add(key);
        unitsUpserted += 1;
      }

      // Products: deduplicate by normalized title + unit, not by code alone.
      // The source itself reuses one code for three different product descriptions.
      const currentProducts = await tx.preInvoiceProduct.findMany();
      for (const product of payload.products) {
        const existing = currentProducts.find(
          (row) =>
            normalize(row.title) === normalize(product.title) &&
            normalizeUnit(row.unit) === normalizeUnit(product.unit)
        );
        const id = existing?.id ?? product.id;
        await tx.preInvoiceProduct.upsert({
          where: { id },
          create: {
            id,
            title: product.title,
            code: product.code,
            unit: product.unit,
            kind: product.kind,
            createdAt: now,
            updatedAt: now,
          },
          update: {
            title: product.title,
            code: product.code,
            unit: product.unit,
            kind: product.kind,
            updatedAt: now,
          },
        });
        productsUpserted += 1;
      }

      // Templates: update an existing template with the same normalized name, otherwise create it.
      const currentTemplates = await tx.preInvoiceTemplate.findMany();
      for (const template of payload.templates) {
        const key = normalize(template.name);
        const existing = currentTemplates.find((row) => normalize(row.name) === key);
        const id = existing?.id ?? template.id;
        await tx.preInvoiceTemplate.upsert({
          where: { id },
          create: {
            id,
            name: template.name,
            normalizedName: key,
            draft: template.draft,
            createdAt: now,
            updatedAt: now,
          },
          update: {
            name: template.name,
            normalizedName: key,
            draft: template.draft,
            updatedAt: now,
          },
        });
        templatesUpserted += 1;
      }

      // All historical documents are stored as unlinked pre-invoices; upserts make re-running safe.
      for (const invoice of payload.invoices) {
        const draft = invoice.draft;
        const totals = getTotals(draft);
        const fields = {
          customerName: invoice.customerName,
          invoiceNumber: draft.invoiceNumber,
          issueDate: draft.issueDate,
          sellerName: draft.seller.name,
          buyerName: draft.buyer.name,
          sellerNationalId: draft.seller.nationalId,
          buyerNationalId: draft.buyer.nationalId,
          color: draft.color,
          outputTemplate: 'original',
          draft,
          grossAmount: decimal(totals.gross),
          discountAmount: decimal(totals.discount),
          netAmount: decimal(totals.net),
          taxAmount: decimal(totals.tax),
          totalAmount: decimal(totals.total),
          leadId: null,
        };
        await tx.preInvoice.upsert({
          where: { id: invoice.id },
          create: {
            id: invoice.id,
            ...fields,
            isConvertedToInvoice: false,
            createdAt: now,
            updatedAt: now,
          },
          // Do not reset isConvertedToInvoice if this script is run again later.
          update: { ...fields, updatedAt: now },
        });

        const itemIds = [];
        for (const [index, item] of draft.items.entries()) {
          itemIds.push(item.id);
          await tx.preInvoiceItem.upsert({
            where: {
              preInvoiceId_sourceItemId: { preInvoiceId: invoice.id, sourceItemId: item.id },
            },
            create: {
              preInvoiceId: invoice.id,
              sourceItemId: item.id,
              sortOrder: index,
              code: item.code,
              description: item.description,
              quantity: decimal(item.quantity),
              unit: item.unit,
              unitPrice: decimal(item.unitPrice),
              discount: decimal(item.discount),
            },
            update: {
              sortOrder: index,
              code: item.code,
              description: item.description,
              quantity: decimal(item.quantity),
              unit: item.unit,
              unitPrice: decimal(item.unitPrice),
              discount: decimal(item.discount),
            },
          });
        }
        await tx.preInvoiceItem.deleteMany({
          where: { preInvoiceId: invoice.id, sourceItemId: { notIn: itemIds } },
        });
        invoicesUpserted += 1;
      }

      return {
        companiesUpserted,
        productsUpserted,
        unitsAdded: unitsUpserted,
        templatesUpserted,
        invoicesUpserted,
      };
    },
    { timeout: 60000 }
  );

  console.log('\nانتقال داده‌ها با موفقیت انجام شد:');
  console.log(JSON.stringify(counts, null, 2));
  console.log('هیچ Leadی متصل نشد و هیچ رکورد موجودی حذف نشد.');
}

run()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
