'use client';

import type { InvoiceItem, SavedProduct, SavedUnit } from '../../../types/preinvoice';
import { Field } from '../field';
import { GroupedNumberInput } from '../grouped-number-input';
import { ItemCodeField } from './item-code-field';
import { ItemDescriptionField } from './item-description-field';
import { ItemUnitField } from './item-unit-field';

interface ItemRowFieldsProps {
  item: InvoiceItem;
  index: number;
  units: SavedUnit[];
  products: SavedProduct[];
  onUpdate: <K extends keyof InvoiceItem>(field: K, value: InvoiceItem[K]) => void;
  onOpenLookup: () => void;
  onSelectProduct: (product: SavedProduct) => void;
  onSaveProduct: () => void;
}

export function ItemRowFields(props: ItemRowFieldsProps) {
  const { item, index, units, products, onUpdate, onOpenLookup, onSelectProduct, onSaveProduct } =
    props;

  return (
    <div className="grid grid-cols-2 items-start gap-x-3 gap-y-3.5 lg:grid-cols-12 lg:items-start lg:gap-x-4">
      <ItemCodeField
        item={item}
        onOpenLookup={onOpenLookup}
        onChange={(v) => onUpdate('code', v)}
      />
      <ItemDescriptionField
        item={item}
        products={products}
        onChange={(v) => onUpdate('description', v)}
        onSelectProduct={onSelectProduct}
        onSaveProduct={onSaveProduct}
      />
      <Field label="تعداد" className="col-span-1 min-w-0 lg:col-span-2">
        <GroupedNumberInput
          value={item.quantity}
          onChange={(v) => onUpdate('quantity', v)}
          label={`تعداد قلم ${index + 1}`}
        />
      </Field>
      <ItemUnitField
        item={item}
        index={index}
        units={units}
        onChange={(v) => onUpdate('unit', v)}
      />
      <Field label="مبلغ واحد (ریال)" className="col-span-2 min-w-0 lg:col-span-4">
        <GroupedNumberInput
          value={item.unitPrice}
          onChange={(v) => onUpdate('unitPrice', v)}
          label={`مبلغ واحد قلم ${index + 1}`}
          amountCurrency="ریال"
          amountInWordsCurrency="تومان"
        />
      </Field>
      <Field label="تخفیف (ریال)" className="col-span-2 min-w-0 lg:col-span-4">
        <GroupedNumberInput
          value={item.discount}
          onChange={(v) => onUpdate('discount', v)}
          label={`تخفیف قلم ${index + 1}`}
          amountCurrency="ریال"
          amountInWordsCurrency="تومان"
        />
      </Field>
    </div>
  );
}
