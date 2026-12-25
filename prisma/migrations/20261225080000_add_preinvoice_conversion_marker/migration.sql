-- Add an explicit marker so archived pre-invoices can later be marked as converted.
ALTER TABLE "PreInvoice"
ADD COLUMN "isConvertedToInvoice" BOOLEAN NOT NULL DEFAULT false;
