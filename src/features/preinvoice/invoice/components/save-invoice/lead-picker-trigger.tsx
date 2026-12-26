'use client';

import { useEffect, useState } from 'react';

import { ChevronDown } from 'lucide-react';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { Lead } from '@/features/leads/types/leads-types';
import { Button } from '@/features/preinvoice/components/ui/button';

import { leadArchiveName, useLeadPicker } from '../../../hooks/use-lead-picker';
import { LeadPickerList } from './lead-picker-list';

interface LeadPickerTriggerProps {
  leads: Lead[];
  initialLeadId: string;
  open: boolean;
  resetKey: number;
  onPick: (lead: Lead) => void;
}

export function LeadPickerTrigger(props: LeadPickerTriggerProps) {
  const { leads, initialLeadId, open, resetKey, onPick } = props;
  const picker = useLeadPicker({ leads, initialLeadId });
  const [pickerOpen, setPickerOpen] = useState(false);

  // Reset internal state each time the parent dialog opens.
  useEffect(() => {
    if (open) picker.reset();
  }, [open, resetKey]);

  return (
    <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          className="h-10 w-full justify-between gap-2 px-3 font-normal"
        >
          <span className="min-w-0 truncate text-right">
            {picker.selectedLead ? leadArchiveName(picker.selectedLead) : 'انتخاب سرنخ...'}
          </span>
          <ChevronDown size={16} className="text-muted-foreground shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(440px,calc(100vw-2rem))] p-2.5">
        <LeadPickerList
          leads={picker.filteredLeads}
          leadId={picker.leadId}
          search={picker.search}
          onSearchChange={picker.setSearch}
          onPick={(lead) => {
            picker.setLeadId(lead.id);
            setPickerOpen(false);
            onPick(lead);
          }}
          statusLabelOf={picker.statusLabelOf}
        />
        <p className="text-muted-foreground border-t px-2 pt-2 text-[10px]">
          {picker.filteredLeads.length.toLocaleString('fa-IR')} سرنخ از{' '}
          {picker.uniqueLeads.length.toLocaleString('fa-IR')} مورد
        </p>
      </PopoverContent>
    </Popover>
  );
}
