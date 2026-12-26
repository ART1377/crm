'use client';

import { Building2, Check, Plus, Search } from 'lucide-react';

import type { SavedCompany } from '../../../types/preinvoice';

interface AutocompleteOptionListProps {
  listboxId: string;
  companies: SavedCompany[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onSelect: (company: SavedCompany) => void;
  canCreate: boolean;
  exactMatch: boolean;
  query: string;
  onCreateClick: () => void;
}

export function AutocompleteOptionList(props: AutocompleteOptionListProps) {
  const {
    listboxId,
    companies,
    activeIndex,
    onActiveIndexChange,
    onSelect,
    canCreate,
    exactMatch,
    query,
    onCreateClick,
  } = props;

  return (
    <>
      <div
        id={listboxId}
        role="listbox"
        aria-label="شرکت‌های ذخیره‌شده"
        className="max-h-64 overflow-y-auto"
      >
        <div className="flex items-center gap-2 px-3 py-2 text-[10px] font-semibold text-slate-400">
          <Search size={13} />
          جست‌وجو بر اساس نام شرکت یا شناسه ملی
        </div>
        {companies.map((company, index) => (
          <button
            key={company.id}
            id={`${listboxId}-option-${company.id}`}
            type="button"
            role="option"
            aria-selected={index === activeIndex}
            onPointerDown={(e) => e.preventDefault()}
            onMouseEnter={() => onActiveIndexChange(index)}
            onClick={() => onSelect(company)}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right transition-colors hover:bg-slate-50 ${index === activeIndex ? 'bg-slate-50' : ''}`}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
              <Building2 size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-bold text-slate-800">
                {company.details.name}
              </span>
              <span className="mt-1 block truncate text-[10px] text-slate-400" dir="ltr">
                شناسه ملی: {company.details.nationalId || 'ثبت نشده'}
              </span>
            </span>
            <Check size={15} className="shrink-0 text-slate-300" />
          </button>
        ))}
        {companies.length === 0 ? (
          <p className="px-3 py-4 text-center text-xs leading-6 text-slate-400">
            شرکتی با این مشخصات پیدا نشد. می‌توانی همین نام را به دفترچه شرکت‌ها اضافه کنی.
          </p>
        ) : null}
      </div>
      {canCreate && !exactMatch ? (
        <div className="border-t border-slate-100 pt-1.5">
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={onCreateClick}
            className="text-primary hover:bg-primary/5 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-right text-xs font-bold transition"
          >
            <Plus size={15} />
            افزودن «{query.trim()}» به دفترچه شرکت‌ها
          </button>
        </div>
      ) : null}
    </>
  );
}
