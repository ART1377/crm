'use client';

import { Plus } from 'lucide-react';

import { Button } from '@/features/preinvoice/components/ui/button';
import { MAX_VISIBLE_ITEMS } from '../../constants/defaults';
import { useLineItemsEditor } from '../../hooks/use-line-items-editor';
import type { InvoiceItem, SavedProduct, SavedUnit } from '../../types/preinvoice';
import { EmptyItemsState } from './line-items/empty-items-state';
import { ItemsProgress } from './line-items/items-progress';
import { LineItemRow } from './line-items/line-item-row';
import { SectionCard } from './section-card';
import { StuffIdLookupDialog } from './stuff-id-lookup-dialog';

interface LineItemsEditorProps {
  items: InvoiceItem[];
  units: SavedUnit[];
  products: SavedProduct[];
  onChange: (items: InvoiceItem[]) => void;
  onSaveProduct: (product: Pick<SavedProduct, 'title' | 'code' | 'unit' | 'kind'>) => void;
}

export function LineItemsEditor(props: LineItemsEditorProps) {
  const { items, units, products, onChange, onSaveProduct } = props;
  const editor = useLineItemsEditor({ items, onChange, onSaveProduct });

  return (
    <SectionCard
      title="کالاها و خدمات"
      step="۰۴"
      overflowVisible
      description={`حداکثر ${MAX_VISIBLE_ITEMS} ردیف قابل‌چاپ در قالب اصلی وجود دارد. کالاهای ذخیره‌شده از کاتالوگ داخلی پیشنهاد می‌شوند.`}
      icon={<span className="text-sm font-extrabold">۱۰</span>}
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={editor.addItem}
          disabled={items.length >= MAX_VISIBLE_ITEMS}
        >
          <Plus size={15} /> افزودن قلم
        </Button>
      }
      contentClassName="space-y-4"
    >
      <ItemsProgress count={items.length} />
      {items.length === 0 ? <EmptyItemsState onAdd={editor.addItem} count={items.length} /> : null}
      {items.map((item, index) => (
        <LineItemRow
          key={item.id}
          item={item}
          index={index}
          units={units}
          products={products}
          onUpdate={(field, value) => editor.updateItem(item.id, field, value)}
          onRemove={() => editor.removeItem(item.id)}
          onOpenLookup={() => editor.openLookup(item)}
          onSelectProduct={(product) => editor.selectProduct(item.id, product)}
          onSaveProduct={() => editor.saveProduct(item)}
        />
      ))}
      <div className="flex items-center justify-between rounded-xl bg-slate-100 px-4 py-3 text-xs text-slate-500">
        <span>تعداد اقلام واردشده</span>
        <span className="font-bold text-slate-800 tabular-nums">
          {items.length} از {MAX_VISIBLE_ITEMS}
        </span>
      </div>
      {editor.lookupTarget ? (
        <StuffIdLookupDialog
          key={editor.lookupTarget.itemId}
          initialQuery={editor.lookupTarget.initialQuery}
          onClose={editor.closeLookup}
          onSelect={editor.selectStuffId}
        />
      ) : null}
    </SectionCard>
  );
}
