'use client';

import { Check, Search } from 'lucide-react';

import type { Lead } from '@/features/leads/types/leads-types';
import { Input } from '@/features/preinvoice/components/ui/input';

import { leadArchiveName } from '../../../hooks/use-lead-picker';

interface LeadPickerListProps {
  leads: Lead[];
  leadId: string;
  search: string;
  onSearchChange: (value: string) => void;
  onPick: (lead: Lead) => void;
  statusLabelOf: (status: string) => string;
}

export function LeadPickerList(props: LeadPickerListProps) {
  const { leads, leadId, search, onSearchChange, onPick, statusLabelOf } = props;

  return (
    <>
      <div className="relative">
        <Search
          size={15}
          className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
        />
        <Input
          autoFocus
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="جست‌وجوی شرکت، شخص یا شماره تماس..."
          className="h-9 pr-9"
        />
      </div>
      <div className="mt-2 max-h-64 space-y-1 overflow-y-auto">
        {leads.length ? (
          leads.map((lead) => {
            const selected = lead.id === leadId;
            const statusLabel = statusLabelOf(lead.status);
            return (
              <button
                type="button"
                key={lead.id}
                onClick={() => onPick(lead)}
                className={`hover:bg-muted flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-right transition ${selected ? 'bg-primary/5 text-primary' : ''}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {leadArchiveName(lead)}
                  </span>
                  <span className="text-muted-foreground mt-0.5 block truncate text-[10px]">
                    {statusLabel}
                    {lead.phoneNumber ? ` · ${lead.phoneNumber}` : ''}
                  </span>
                </span>
                {selected ? <Check size={16} className="shrink-0" /> : null}
              </button>
            );
          })
        ) : (
          <p className="text-muted-foreground px-3 py-6 text-center text-xs">
            سرنخی با این فیلتر و عبارت جست‌وجو پیدا نشد.
          </p>
        )}
      </div>
    </>
  );
}
