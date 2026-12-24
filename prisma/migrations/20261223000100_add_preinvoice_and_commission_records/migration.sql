-- Additive migration only. Existing CRM tables and rows are not modified.
CREATE TABLE "PreInvoice" (
  "id" TEXT NOT NULL,
  "invoiceNumber" TEXT NOT NULL DEFAULT '',
  "issueDate" TEXT NOT NULL,
  "customerName" TEXT NOT NULL,
  "sellerName" TEXT NOT NULL DEFAULT '',
  "buyerName" TEXT NOT NULL DEFAULT '',
  "sellerNationalId" TEXT NOT NULL DEFAULT '',
  "buyerNationalId" TEXT NOT NULL DEFAULT '',
  "color" TEXT NOT NULL DEFAULT '#2563eb',
  "outputTemplate" TEXT NOT NULL DEFAULT 'original',
  "draft" JSONB NOT NULL,
  "grossAmount" DECIMAL(20,0) NOT NULL DEFAULT 0,
  "discountAmount" DECIMAL(20,0) NOT NULL DEFAULT 0,
  "netAmount" DECIMAL(20,0) NOT NULL DEFAULT 0,
  "taxAmount" DECIMAL(20,0) NOT NULL DEFAULT 0,
  "totalAmount" DECIMAL(20,0) NOT NULL DEFAULT 0,
  "leadId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PreInvoice_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PreInvoice_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "PreInvoice_leadId_idx" ON "PreInvoice"("leadId");
CREATE INDEX "PreInvoice_invoiceNumber_idx" ON "PreInvoice"("invoiceNumber");
CREATE INDEX "PreInvoice_issueDate_idx" ON "PreInvoice"("issueDate");
CREATE INDEX "PreInvoice_customerName_idx" ON "PreInvoice"("customerName");
CREATE INDEX "PreInvoice_buyerNationalId_idx" ON "PreInvoice"("buyerNationalId");

CREATE TABLE "PreInvoiceItem" (
  "id" TEXT NOT NULL,
  "preInvoiceId" TEXT NOT NULL,
  "sourceItemId" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "code" TEXT NOT NULL DEFAULT '',
  "description" TEXT NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL,
  "unit" TEXT NOT NULL DEFAULT '',
  "unitPrice" DECIMAL(20,0) NOT NULL,
  "discount" DECIMAL(20,0) NOT NULL DEFAULT 0,
  CONSTRAINT "PreInvoiceItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PreInvoiceItem_preInvoiceId_fkey" FOREIGN KEY ("preInvoiceId") REFERENCES "PreInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PreInvoiceItem_preInvoiceId_sourceItemId_key" ON "PreInvoiceItem"("preInvoiceId", "sourceItemId");
CREATE INDEX "PreInvoiceItem_preInvoiceId_sortOrder_idx" ON "PreInvoiceItem"("preInvoiceId", "sortOrder");
CREATE INDEX "PreInvoiceItem_code_idx" ON "PreInvoiceItem"("code");

CREATE TABLE "PreInvoiceCompany" (
  "id" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'both',
  "name" TEXT NOT NULL,
  "nationalId" TEXT NOT NULL DEFAULT '',
  "economicNumber" TEXT NOT NULL DEFAULT '',
  "normalizedKey" TEXT NOT NULL DEFAULT '',
  "details" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PreInvoiceCompany_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PreInvoiceCompany_name_idx" ON "PreInvoiceCompany"("name");
CREATE INDEX "PreInvoiceCompany_nationalId_idx" ON "PreInvoiceCompany"("nationalId");
CREATE INDEX "PreInvoiceCompany_normalizedKey_idx" ON "PreInvoiceCompany"("normalizedKey");

CREATE TABLE "PreInvoiceProduct" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "code" TEXT NOT NULL DEFAULT '',
  "unit" TEXT NOT NULL DEFAULT '',
  "kind" TEXT NOT NULL DEFAULT 'goods',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PreInvoiceProduct_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PreInvoiceProduct_title_idx" ON "PreInvoiceProduct"("title");
CREATE INDEX "PreInvoiceProduct_code_idx" ON "PreInvoiceProduct"("code");

CREATE TABLE "PreInvoiceUnit" (
  "id" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "normalizedValue" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PreInvoiceUnit_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PreInvoiceUnit_normalizedValue_key" ON "PreInvoiceUnit"("normalizedValue");

CREATE TABLE "PreInvoiceTemplate" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "normalizedName" TEXT NOT NULL,
  "draft" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PreInvoiceTemplate_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PreInvoiceTemplate_normalizedName_idx" ON "PreInvoiceTemplate"("normalizedName");
CREATE INDEX "PreInvoiceTemplate_name_idx" ON "PreInvoiceTemplate"("name");

CREATE TABLE "CommissionInvoice" (
  "id" TEXT NOT NULL,
  "leadId" TEXT,
  "leadBusinessName" TEXT NOT NULL,
  "performingCompany" TEXT NOT NULL,
  "clientCompany" TEXT NOT NULL,
  "invoiceDate" TEXT NOT NULL DEFAULT '',
  "currency" TEXT NOT NULL DEFAULT 'TOMAN',
  "amountBeforeVat" DECIMAL(20,0) NOT NULL,
  "amountAfterVat" DECIMAL(20,0) NOT NULL,
  "totalCommissionPercent" DECIMAL(8,4) NOT NULL,
  "companyCommissionPercent" DECIMAL(8,4) NOT NULL DEFAULT 1.2,
  "ourCommissionPercent" DECIMAL(8,4) NOT NULL,
  "totalCommissionAmount" DECIMAL(20,0) NOT NULL,
  "companyCommissionAmount" DECIMAL(20,0) NOT NULL,
  "ourCommissionAmount" DECIMAL(20,0) NOT NULL,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CommissionInvoice_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CommissionInvoice_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "CommissionInvoice_leadId_idx" ON "CommissionInvoice"("leadId");
CREATE INDEX "CommissionInvoice_createdAt_idx" ON "CommissionInvoice"("createdAt");
CREATE INDEX "CommissionInvoice_performingCompany_idx" ON "CommissionInvoice"("performingCompany");
CREATE INDEX "CommissionInvoice_clientCompany_idx" ON "CommissionInvoice"("clientCompany");
