'use client';

import { Search } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import type { CrossCheckFilter, CrossCheckStats } from '../../types/contacts-cross-check';

interface FiltersToolbarProps {
  filter: CrossCheckFilter;
  onFilterChange: (filter: CrossCheckFilter) => void;
  search: string;
  onSearchChange: (search: string) => void;
  stats: CrossCheckStats;
}

const FILTERS: Array<{ value: CrossCheckFilter; label: string; countKey: keyof CrossCheckStats }> =
  [
    { value: 'all', label: 'همه', countKey: 'totalUnique' },
    { value: 'shared', label: 'مشترک', countKey: 'shared' },
    { value: 'onlyA', label: 'فقط در A', countKey: 'onlyA' },
    { value: 'onlyB', label: 'فقط در B', countKey: 'onlyB' },
  ];

export function FiltersToolbar(props: FiltersToolbarProps) {
  const { filter, onFilterChange, search, onSearchChange, stats } = props;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f.value}
            type="button"
            size="sm"
            variant={filter === f.value ? 'default' : 'outline'}
            onClick={() => onFilterChange(f.value)}
          >
            {f.label}
            <span className="mr-1 text-[10px] opacity-70">
              ({stats[f.countKey].toLocaleString('fa-IR')})
            </span>
          </Button>
        ))}
      </div>
      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="جست‌وجو در شماره یا نام..."
          className="pr-10"
        />
      </div>
    </div>
  );
}
