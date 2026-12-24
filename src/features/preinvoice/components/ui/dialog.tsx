'use client';

import { Dialog as CrmDialog, DialogContent } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
  className?: string;
  closeOnBackdrop?: boolean;
}

/** Compatibility adapter; all pre-invoice dialogs use the shared CRM Radix dialog. */
export function Dialog({
  open,
  onClose,
  labelledBy,
  children,
  className,
  closeOnBackdrop = true,
}: DialogProps) {
  return (
    <CrmDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-labelledby={labelledBy}
        onEscapeKeyDown={(event) => {
          if (!closeOnBackdrop) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (!closeOnBackdrop) event.preventDefault();
        }}
        className={cn('my-auto max-h-[calc(100dvh-2rem)] w-full overflow-y-auto', className)}
      >
        {children}
      </DialogContent>
    </CrmDialog>
  );
}
