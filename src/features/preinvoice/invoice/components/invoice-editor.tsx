'use client';

import { AppNavigation } from '../../components/app-navigation';
import { useInvoiceEditor } from '../../hooks/use-invoice-editor';
import { InvoiceHeader } from './invoice-header';
import { InvoiceMetaCard } from './invoice-meta-card';
import { LineItemsEditor } from './line-items-editor';
import { PartiesGrid } from './parties-grid';
import { PaymentNotesCard } from './payment-notes-card';
import { SaveInvoiceDialog } from './save-invoice-dialog';
import { SummaryCard } from './summary-card';

interface InvoiceEditorProps {
  invoiceId?: string;
}

export function InvoiceEditor({ invoiceId }: InvoiceEditorProps) {
  const editor = useInvoiceEditor({ invoiceId });
  const { draft, companies, units, products, customerLeads, linkedLeadId } = editor;

  return (
    <>
      <AppNavigation active="create" />
      <main className="mx-auto min-h-full w-full max-w-[1400px] px-4 py-4 sm:px-6 lg:px-7 lg:py-6">
        <InvoiceHeader
          exporting={editor.exporting}
          saving={editor.saving || editor.isInitializing}
          isSaved={Boolean(editor.activeInvoiceId)}
          onSave={() => editor.setSaveDialogOpen(true)}
          onExport={editor.exportFile}
        />

        <div className="space-y-4">
          <InvoiceMetaCard
            invoiceNumber={draft.invoiceNumber}
            issueDate={draft.issueDate}
            color={draft.color}
            onColorChange={editor.updateColor}
            onChange={editor.updateMeta}
          />

          <PartiesGrid
            draft={draft}
            companies={companies}
            onPartyChange={editor.updateParty}
            onSelectCompany={editor.selectCompany}
            onCreateCompany={editor.createCompany}
          />

          <LineItemsEditor
            items={draft.items}
            units={units}
            products={products}
            onSaveProduct={editor.saveProductToCatalogue}
            onChange={editor.updateItems}
          />

          <div className="grid items-stretch gap-4 xl:grid-cols-2">
            <PaymentNotesCard
              paymentCondition={draft.paymentCondition}
              notes={draft.notes}
              onPaymentChange={editor.updatePaymentCondition}
              onNotesChange={editor.updateNotes}
            />
            <SummaryCard
              totals={editor.totals}
              itemCount={draft.items.length}
              amountInWords={editor.amountInWords}
            />
          </div>
        </div>

        {editor.isInitializing && (
          <span className="sr-only" role="status">
            در حال بارگذاری اطلاعات ذخیره‌شده
          </span>
        )}

        <footer className="mt-8 border-t border-slate-200/80 pt-4 text-center text-[11px] leading-6 text-slate-400">
          مدیریت شرکت‌ها، واحدها، کاتالوگ و آرشیو از منوی اطلاعات پایه در دسترس است.
        </footer>
      </main>

      <SaveInvoiceDialog
        open={editor.saveDialogOpen}
        onClose={() => editor.setSaveDialogOpen(false)}
        onSave={editor.persistInvoice}
        isSaving={editor.saving}
        leads={customerLeads}
        initialLeadId={linkedLeadId}
      />
    </>
  );
}
