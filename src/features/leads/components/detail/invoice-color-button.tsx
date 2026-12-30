'use client';

import { useState } from 'react';

import toast from 'react-hot-toast';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

import { preInvoiceDataClient } from '@/features/preinvoice/api/collections-client';
import { ColorPicker } from '@/features/preinvoice/invoice/components/color-picker';
import type { SavedInvoice } from '@/features/preinvoice/types/preinvoice';

interface InvoiceColorButtonProps {
  invoice: SavedInvoice;
  onUpdated: () => void;
}

export function InvoiceColorButton({ invoice, onUpdated }: InvoiceColorButtonProps) {
  const [open, setOpen] = useState(false);
  const [localColor, setLocalColor] = useState(invoice.draft.color);
  const [saving, setSaving] = useState(false);

  const saveColor = async (color: string) => {
    setSaving(true);
    try {
      await preInvoiceDataClient.invoices.update({
        ...invoice,
        draft: { ...invoice.draft, color },
        updatedAt: new Date().toISOString(),
      });
      toast.success('رنگ خروجی تغییر کرد.');
      onUpdated();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تغییر رنگ انجام نشد.');
      setLocalColor(invoice.draft.color);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenChange = async (nextOpen: boolean) => {
    if (nextOpen) {
      setLocalColor(invoice.draft.color);
      setOpen(true);
      return;
    }
    setOpen(false);
    const changed = localColor.toUpperCase() !== invoice.draft.color.toUpperCase();
    if (changed) await saveColor(localColor);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={saving}
          className="shrink-0"
          title={`تغییر رنگ خروجی (فعلی: ${localColor.toUpperCase()})`}
          aria-label="تغییر رنگ خروجی"
        >
          <span
            className="size-4 rounded-full border border-black/15 transition-transform hover:scale-110"
            style={{ backgroundColor: localColor }}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <ColorPicker value={localColor} onChange={setLocalColor} />
        <p className="text-muted-foreground mt-2 text-[10px]">
          تغییرات هنگام بستن پنجره ذخیره می‌شود.
        </p>
      </PopoverContent>
    </Popover>
  );
}
