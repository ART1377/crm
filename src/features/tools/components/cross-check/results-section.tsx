'use client';

import { useCrossCheckResults } from '../../hooks/use-cross-check-results';
import type { CrossCheckPerson, CrossCheckStats } from '../../types/contacts-cross-check';
import { BulkActions } from './bulk-actions';
import { ContactsList } from './contacts-list';
import { FiltersToolbar } from './filters-toolbar';

interface ResultsSectionProps {
  items: CrossCheckPerson[];
  stats: CrossCheckStats;
}

export function ResultsSection({ items, stats }: ResultsSectionProps) {
  const r = useCrossCheckResults(items);
  const selectedItems = items.filter((i) => r.selectedIds.has(i.id));

  return (
    <div className="space-y-4">
      <FiltersToolbar
        filter={r.filter}
        onFilterChange={r.setFilter}
        search={r.search}
        onSearchChange={r.setSearch}
        stats={stats}
      />
      <BulkActions
        selectedCount={r.selectedIds.size}
        totalCount={r.visibleItems.length}
        visibleItems={r.visibleItems}
        allItems={items}
        selectedItems={selectedItems}
        onExportSelected={r.exportSelected}
        onExportAll={r.exportAllVisible}
        onClearSelection={r.clearSelection}
      />
      {r.visibleItems.length === 0 ? (
        <div className="text-muted-foreground py-8 text-center text-sm">
          مخاطبی با این فیلتر یا جست‌وجو پیدا نشد
        </div>
      ) : (
        <ContactsList
          items={r.visibleItems}
          selectedIds={r.selectedIds}
          onToggleOne={r.toggleOne}
          onToggleAll={r.toggleAllVisible}
        />
      )}
    </div>
  );
}
