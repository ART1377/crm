'use client';

import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import type { CrossCheckPerson } from '../../types/contacts-cross-check';

interface ContactsListProps {
  items: CrossCheckPerson[];
  selectedIds: Set<string>;
  onToggleOne: (id: string) => void;
  onToggleAll: () => void;
}

function statusBadge(item: CrossCheckPerson) {
  if (item.inA && item.inB) return <Badge className="bg-green-100 text-green-800">مشترک</Badge>;
  if (item.inA) return <Badge className="bg-purple-100 text-purple-800">فقط A</Badge>;
  return <Badge className="bg-orange-100 text-orange-800">فقط B</Badge>;
}

function PhonesList({ phones }: { phones: string[] }) {
  return (
    <div className="flex flex-col gap-0.5">
      {phones.map((p) => (
        <span key={p} dir="ltr" className="font-mono text-xs">
          {p}
        </span>
      ))}
    </div>
  );
}

export function ContactsList(props: ContactsListProps) {
  const { items, selectedIds, onToggleOne, onToggleAll } = props;
  const allSelected = items.length > 0 && items.every((i) => selectedIds.has(i.id));

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox checked={allSelected} onCheckedChange={onToggleAll} />
            </TableHead>
            <TableHead className="text-start">شماره‌ها</TableHead>
            <TableHead className="text-start">نام در A</TableHead>
            <TableHead className="text-start">نام در B</TableHead>
            <TableHead className="text-center">وضعیت</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                <Checkbox
                  checked={selectedIds.has(item.id)}
                  onCheckedChange={() => onToggleOne(item.id)}
                />
              </TableCell>
              <TableCell>
                <PhonesList phones={item.phones} />
              </TableCell>
              <TableCell className="text-sm">{item.nameA || '—'}</TableCell>
              <TableCell className="text-sm">{item.nameB || '—'}</TableCell>
              <TableCell className="text-center">{statusBadge(item)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
