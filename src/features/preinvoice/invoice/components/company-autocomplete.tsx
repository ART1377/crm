'use client';

import { useState } from 'react';

import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { Input } from '@/features/preinvoice/components/ui/input';
import { useCompanyAutocomplete } from '../../hooks/use-company-autocomplete';
import type { CompanyRole, PartyDetails, SavedCompany } from '../../types/preinvoice';
import { AutocompleteOptionList } from './company/autocomplete-option-list';
import { CompanyCreateDialog } from './company/company-create-dialog';

interface CompanyAutocompleteProps {
  label: string;
  value: string;
  field: 'name' | 'nationalId';
  companies: SavedCompany[];
  onChange: (value: string) => void;
  onSelect: (company: SavedCompany) => void;
  placeholder: string;
  createRole?: CompanyRole;
  onCreateCompany?: (details: PartyDetails, role: CompanyRole) => Promise<SavedCompany | null>;
}

export function CompanyAutocomplete(props: CompanyAutocompleteProps) {
  const {
    label,
    value,
    field,
    companies,
    onChange,
    onSelect,
    placeholder,
    createRole = 'both',
    onCreateCompany,
  } = props;

  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');

  const canCreate = field === 'name' && Boolean(onCreateCompany) && Boolean(value.trim());

  const openCreate = () => {
    setCreateName(value.trim());
    ac.setOpen(false);
    setCreateOpen(true);
  };

  const ac = useCompanyAutocomplete({
    value,
    companies,
    canCreate,
    onSelect: (company) => {
      onSelect(company);
      ac.setOpen(false);
    },
    startCreate: openCreate,
  });

  return (
    <>
      <Popover open={ac.open} onOpenChange={ac.setOpen}>
        <PopoverAnchor asChild>
          <div className="relative min-w-0">
            <Input
              value={value}
              onChange={(e) => {
                onChange(e.target.value);
                ac.setActiveIndex(0);
                ac.setOpen(true);
              }}
              onFocus={() => ac.setOpen(true)}
              onKeyDown={ac.handleKeyDown}
              placeholder={placeholder}
              autoComplete="off"
              role="combobox"
              aria-label={label}
              aria-expanded={ac.open}
              aria-autocomplete="list"
              aria-controls={ac.open ? ac.listboxId : undefined}
              aria-activedescendant={
                ac.open && ac.filtered[ac.activeIndex]
                  ? `${ac.listboxId}-option-${ac.filtered[ac.activeIndex].id}`
                  : undefined
              }
              dir={field === 'nationalId' ? 'ltr' : 'rtl'}
              className="text-right"
            />
          </div>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          side="bottom"
          sideOffset={5}
          collisionPadding={10}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="z-[70] w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-2rem)] min-w-[min(320px,calc(100vw-2rem))] p-1.5"
        >
          <AutocompleteOptionList
            listboxId={ac.listboxId}
            companies={ac.filtered}
            activeIndex={ac.activeIndex}
            onActiveIndexChange={ac.setActiveIndex}
            onSelect={(company) => {
              onSelect(company);
              ac.setOpen(false);
            }}
            canCreate={canCreate}
            exactMatch={ac.exactMatch}
            query={value}
            onCreateClick={openCreate}
          />
        </PopoverContent>
      </Popover>

      {createOpen && onCreateCompany ? (
        <CompanyCreateDialog
          open
          initialName={createName}
          role={createRole}
          onCreateCompany={onCreateCompany}
          onCreated={(company) => {
            onSelect(company);
            setCreateOpen(false);
          }}
          onClose={() => setCreateOpen(false)}
        />
      ) : null}
    </>
  );
}
