import { normalizePhoneForMatch, parseVCardPhones } from '@/lib/phone-utils';

import type { ParsedContact } from '../types/contacts-cross-check';

function extractNameFromN(value: string): string {
  const parts = value.split(';');
  const [last, first] = parts;
  return [first, last].filter(Boolean).join(' ').trim();
}

function parseTelsFromValue(rawValue: string, into: string[]): void {
  for (const part of rawValue.split(/[;,]/)) {
    const normalized = normalizePhoneForMatch(part);
    if (normalized && !into.includes(normalized)) into.push(normalized);
  }
}

/**
 * Decode Quoted-Printable: =XX where XX is a hex byte (e.g. =D8=AE → byte 0xD8, 0xAE).
 * Non-ASCII raw characters (rare) are encoded as UTF-8 bytes before decoding.
 */
function decodeQuotedPrintable(value: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '=' && i + 2 < value.length) {
      const hex = value.slice(i + 1, i + 3);
      if (/^[0-9A-Fa-f]{2}$/.test(hex)) {
        bytes.push(parseInt(hex, 16));
        i += 2;
        continue;
      }
    }
    const code = value.charCodeAt(i);
    if (code < 128) {
      bytes.push(code);
    } else {
      // Fallback: encode non-ASCII raw chars to UTF-8 bytes.
      for (const b of new TextEncoder().encode(ch)) bytes.push(b);
    }
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes));
}

/**
 * Unfold vCard lines:
 *  - Standard folding: next line starts with whitespace (space/tab) → strip leading ws and join.
 *  - QP soft breaks (vCard 2.1): line ends with '=' → strip '=' and join with next line.
 * Both mechanisms are applied per line, based on whether the header mentions QUOTED-PRINTABLE.
 */
function preprocessVCard(text: string): string[] {
  const rawLines = text.split(/\r?\n/);
  const result: string[] = [];
  let i = 0;

  while (i < rawLines.length) {
    let line = rawLines[i];
    const colonIdx = line.indexOf(':');
    const header = colonIdx > 0 ? line.slice(0, colonIdx) : '';
    const isQP = /QUOTED-PRINTABLE/i.test(header);

    while (i + 1 < rawLines.length) {
      const next = rawLines[i + 1];
      if (isQP && line.endsWith('=')) {
        line = line.slice(0, -1) + next;
        i++;
      } else if (next.startsWith(' ') || next.startsWith('\t')) {
        line += next.slice(1);
        i++;
      } else {
        break;
      }
    }
    result.push(line);
    i++;
  }

  return result;
}

function parseVCardBlocks(vcfText: string): ParsedContact[] {
  const contacts: ParsedContact[] = [];
  const lines = preprocessVCard(vcfText);
  let current: { name: string; phones: string[]; hasFN: boolean } | null = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    if (/^BEGIN:VCARD/i.test(line)) {
      current = { name: '', phones: [], hasFN: false };
    } else if (/^END:VCARD/i.test(line)) {
      if (current) for (const phone of current.phones) contacts.push({ phone, name: current.name });
      current = null;
    } else if (current) {
      const idx = line.indexOf(':');
      if (idx === -1) continue;

      const header = line.slice(0, idx);
      const rawValue = line.slice(idx + 1);
      const isQP = /QUOTED-PRINTABLE/i.test(header);
      const value = isQP ? decodeQuotedPrintable(rawValue).trim() : rawValue.trim();

      if (/^FN[;:]/i.test(line)) {
        current.name = value;
        current.hasFN = true;
      } else if (/^N[;:]/i.test(line) && !current.hasFN) {
        current.name = extractNameFromN(value);
      } else if (/^TEL[;:]/i.test(line)) {
        parseTelsFromValue(value, current.phones);
      }
    }
  }

  return contacts;
}

export function parseVCardWithNames(vcfText: string): ParsedContact[] {
  if (/BEGIN:VCARD/i.test(vcfText)) return parseVCardBlocks(vcfText);
  return parseVCardPhones(vcfText).map((phone) => ({ phone, name: '' }));
}
