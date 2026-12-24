import type { ReactNode } from 'react';

interface FieldProps {
  label: string;
  children: ReactNode;
  hint?: string;
  className?: string;
  required?: boolean;
}

export function Field({ label, children, hint, className = '', required = false }: FieldProps) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-2 flex min-h-5 items-center gap-1 text-xs leading-5 font-bold text-slate-700">
        {label}
        {required ? <span className="text-rose-500">*</span> : null}
      </span>
      {children}
      {hint ? (
        <span className="mt-1.5 block text-[11px] leading-5 text-slate-500">{hint}</span>
      ) : null}
    </label>
  );
}
