import type { CrossCheckPerson } from '../types/contacts-cross-check';

export const ALL_COLUMNS = [
  { key: 'phones', label: 'شماره‌ها' },
  { key: 'nameA', label: 'نام در A' },
  { key: 'nameB', label: 'نام در B' },
  { key: 'status', label: 'وضعیت' },
] as const;

export type ColumnKey = (typeof ALL_COLUMNS)[number]['key'];

function statusLabel(person: CrossCheckPerson): string {
  if (person.inA && person.inB) return 'مشترک';
  if (person.inA) return 'فقط A';
  return 'فقط B';
}

function getCellValue(person: CrossCheckPerson, key: ColumnKey): string {
  switch (key) {
    case 'phones':
      return person.phones.join(', ');
    case 'nameA':
      return person.nameA || '';
    case 'nameB':
      return person.nameB || '';
    case 'status':
      return statusLabel(person);
    default:
      return '';
  }
}

export function exportToText(persons: CrossCheckPerson[], columns: ColumnKey[], fileName?: string) {
  const lines = persons.map((person, index) => {
    const items = columns
      .map((key) => {
        const value = getCellValue(person, key);
        if (!value) return null;
        const label = ALL_COLUMNS.find((c) => c.key === key)!.label;
        return `  ${label}: ${value}`;
      })
      .filter(Boolean);
    return [`${index + 1}. 📋 ${person.phones[0] || '—'}`, ...items, ''].join('\n');
  });

  const headerParts = [
    `گزارش تطبیق مخاطبین - ${new Date().toLocaleDateString('fa-IR')}`,
    '='.repeat(40),
  ];

  const content = [...headerParts, '', ...lines].join('\n');

  const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName
    ? `${fileName}.txt`
    : `contacts-cross-check-${new Date().toLocaleDateString('fa-IR').replace(/\//g, '-')}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToCsv(persons: CrossCheckPerson[], columns: ColumnKey[], fileName?: string) {
  const headers = columns.map((key) => ALL_COLUMNS.find((c) => c.key === key)!.label);

  const escapeCsv = (value: string): string => {
    if (!value) return '';
    return `"${value.replace(/"/g, '""')}"`;
  };

  const escapePhoneCell = (value: string): string => {
    if (!value) return '';
    // Single pure-digit phone: protect against Excel number coercion (drops leading 0)
    if (/^\d+$/.test(value)) return `=""${value}""`;
    // Multiple phones or text: just quote as CSV
    return escapeCsv(value);
  };

  const rows = persons.map((person) =>
    columns.map((key) => {
      const value = getCellValue(person, key);
      return key === 'phones' ? escapePhoneCell(value) : escapeCsv(value);
    })
  );

  const csvLines = [headers.map((h) => `"${h}"`).join(','), ...rows.map((row) => row.join(','))];

  const csvContent = csvLines.join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName
    ? `${fileName}.csv`
    : `contacts-cross-check-${new Date().toLocaleDateString('fa-IR').replace(/\//g, '-')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
