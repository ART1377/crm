import type { CrossCheckPerson } from '../types/contacts-cross-check';

function buildPersonVCard(name: string, phones: string[]): string {
  const lines: string[] = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${name}`];
  for (const phone of phones) {
    const clean = phone.replace(/[^0-9]/g, '');
    const type = clean.startsWith('09') ? 'CELL' : 'WORK';
    lines.push(`TEL;TYPE=${type}:${clean}`);
  }
  lines.push('END:VCARD');
  return lines.join('\n');
}

export function downloadPersonsVCard(persons: CrossCheckPerson[]): void {
  if (persons.length === 0) return;

  const vcards = persons.map((p) => buildPersonVCard(p.nameA || p.nameB || 'مخاطب', p.phones));
  const combined = vcards.join('\n');

  const fileName = `contacts-${new Date().toLocaleDateString('fa-IR').replace(/\//g, '-')}`;
  const blob = new Blob([combined], { type: 'text/vcard;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.vcf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
