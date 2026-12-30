import type { ReactNode } from 'react';

import { Label } from '@/components/ui/label';

interface FieldProps {
  label: string;
  children: ReactNode;
  hint?: string;
}

export function Field({ label, children, hint }: FieldProps) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label className="text-xs font-semibold">{label}</Label>
      {children}
      {hint ? <p className="text-muted-foreground text-[10px] leading-5">{hint}</p> : null}
    </div>
  );
}
