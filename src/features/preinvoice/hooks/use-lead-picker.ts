'use client';

import { useMemo, useState } from 'react';

import { LEAD_STATUSES } from '@/features/leads/constants/leads-constants';
import type { Lead } from '@/features/leads/types/leads-types';

export function leadArchiveName(lead: Lead): string {
  const company = lead.businessName.trim();
  const person = lead.contactPerson?.trim();
  return person ? `${company} - ${person}` : company;
}

function normalizeSearch(value: string) {
  return value
    .toLocaleLowerCase('fa-IR')
    .replace(/[ي]/g, 'ی')
    .replace(/[ك]/g, 'ک')
    .replace(/[\u200c\s]+/g, ' ')
    .trim();
}

function statusLabelOf(status: string): string {
  return LEAD_STATUSES.find((s) => s.value === status)?.label ?? status;
}

interface UseLeadPickerOptions {
  leads: Lead[];
  initialLeadId: string;
}

export function useLeadPicker({ leads, initialLeadId }: UseLeadPickerOptions) {
  const [leadId, setLeadId] = useState(initialLeadId);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [search, setSearch] = useState('');

  // Defensive dedup: an upstream paginated response may contain overlaps.
  const uniqueLeads = useMemo(
    () => Array.from(new Map(leads.filter((l) => Boolean(l?.id)).map((l) => [l.id, l])).values()),
    [leads]
  );

  const selectedLead = useMemo(
    () => uniqueLeads.find((l) => l.id === leadId),
    [leadId, uniqueLeads]
  );

  const filteredLeads = useMemo(() => {
    const query = normalizeSearch(search);
    return uniqueLeads
      .filter((l) => selectedStatuses.length === 0 || selectedStatuses.includes(l.status))
      .filter((l) => {
        if (!query) return true;
        return normalizeSearch(
          `${l.businessName} ${l.contactPerson ?? ''} ${l.phoneNumber}`
        ).includes(query);
      })
      .sort((a, b) => leadArchiveName(a).localeCompare(leadArchiveName(b), 'fa'));
  }, [uniqueLeads, search, selectedStatuses]);

  const reset = () => {
    setLeadId(initialLeadId);
    setSelectedStatuses([]);
    setSearch('');
  };

  return {
    leadId,
    setLeadId,
    selectedLead,
    selectedStatuses,
    setSelectedStatuses,
    search,
    setSearch,
    uniqueLeads,
    filteredLeads,
    reset,
    statusLabelOf,
    leadArchiveName,
  };
}
