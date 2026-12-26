'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { useCompanyCreateForm } from '../../../hooks/use-company-create-form';
import type { CompanyRole, PartyDetails, SavedCompany } from '../../../types/preinvoice';
import { CompanyCreateFields } from './company-create-fields';

interface CompanyCreateDialogProps {
  open: boolean;
  initialName: string;
  role: CompanyRole;
  onCreateCompany: (details: PartyDetails, role: CompanyRole) => Promise<SavedCompany | null>;
  onCreated: (company: SavedCompany) => void;
  onClose: () => void;
}

export function CompanyCreateDialog(props: CompanyCreateDialogProps) {
  const { open, initialName, role, onCreateCompany, onCreated, onClose } = props;
  const form = useCompanyCreateForm({ initialName, role, onCreateCompany, onCreated, onClose });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !form.saving) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>افزودن شرکت جدید</DialogTitle>
          <DialogDescription>
            پس از ثبت، این شرکت در دفترچه مشترک ذخیره می‌شود و در پیش‌فاکتورها و فرم فاکتور مشتری
            قابل انتخاب خواهد بود.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.submit} className="space-y-4">
          <CompanyCreateFields details={form.details} onUpdate={form.updateField} />
          <DialogFooter>
            <Button type="submit" disabled={form.saving || !form.details.name.trim()}>
              {form.saving ? 'در حال ثبت...' : 'ثبت و انتخاب شرکت'}
            </Button>
            <Button type="button" variant="outline" disabled={form.saving} onClick={onClose}>
              انصراف
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
