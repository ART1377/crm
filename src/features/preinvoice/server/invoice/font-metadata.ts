import path from 'node:path';

export interface TrueTypeFontMetadata {
  fileName: string;
  familyName: string;
  subfamilyName: string;
  fullName: string;
  postScriptName: string;
  fsType: number;
  aliases: string[];
}

function decodeUtf16Be(bytes: Buffer): string {
  let value = '';
  for (let index = 0; index + 1 < bytes.length; index += 2) {
    value += String.fromCharCode(bytes.readUInt16BE(index));
  }
  return value.replaceAll('\u0000', '').trim();
}

function normalizeFontText(value: string): string {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase('en-US')
    .replace(/[^a-z0-9]/g, '');
}

/** Read OpenType name and OS/2 embedding metadata directly from a TTF file. */
export function readTrueTypeFontMetadata(
  input: Uint8Array,
  fileName: string
): TrueTypeFontMetadata {
  const bytes = Buffer.from(input.buffer, input.byteOffset, input.byteLength);
  if (bytes.length < 12) throw new Error(`${fileName}: فایل فونت معتبر نیست.`);

  const tableCount = bytes.readUInt16BE(4);
  let nameTable: { offset: number; length: number } | undefined;
  let os2Table: { offset: number; length: number } | undefined;

  for (let index = 0; index < tableCount; index += 1) {
    const recordOffset = 12 + index * 16;
    if (recordOffset + 16 > bytes.length) break;
    const tag = bytes.toString('ascii', recordOffset, recordOffset + 4);
    const offset = bytes.readUInt32BE(recordOffset + 8);
    const length = bytes.readUInt32BE(recordOffset + 12);
    if (offset + length > bytes.length) continue;
    if (tag === 'name') nameTable = { offset, length };
    if (tag === 'OS/2') os2Table = { offset, length };
  }

  if (!nameTable || nameTable.length < 6) {
    throw new Error(`${fileName}: جدول نام فونت در فایل TTF پیدا نشد.`);
  }

  const count = bytes.readUInt16BE(nameTable.offset + 2);
  const stringStorageOffset = bytes.readUInt16BE(nameTable.offset + 4);
  const names = new Map<number, Array<{ value: string; score: number }>>();

  for (let index = 0; index < count; index += 1) {
    const recordOffset = nameTable.offset + 6 + index * 12;
    if (recordOffset + 12 > nameTable.offset + nameTable.length) break;

    const platformId = bytes.readUInt16BE(recordOffset);
    const languageId = bytes.readUInt16BE(recordOffset + 4);
    const nameId = bytes.readUInt16BE(recordOffset + 6);
    const length = bytes.readUInt16BE(recordOffset + 8);
    const offset = bytes.readUInt16BE(recordOffset + 10);
    const start = nameTable.offset + stringStorageOffset + offset;
    const end = start + length;
    if (end > nameTable.offset + nameTable.length || end > bytes.length) continue;

    const raw = bytes.subarray(start, end);
    const decoded =
      platformId === 0 || platformId === 3 ? decodeUtf16Be(raw) : raw.toString('latin1').trim();
    if (!decoded) continue;

    // Prefer Windows/Unicode English records, then other Unicode records.
    const score =
      (platformId === 3 ? 100 : platformId === 0 ? 80 : 20) +
      (languageId === 0x0409 || languageId === 0 ? 10 : 0);
    const entries = names.get(nameId) ?? [];
    entries.push({ value: decoded, score });
    names.set(nameId, entries);
  }

  const best = (ids: number[]): string => {
    for (const id of ids) {
      const entries = names.get(id);
      if (entries?.length) {
        return [...entries].sort((left, right) => right.score - left.score)[0]?.value ?? '';
      }
    }
    return '';
  };

  const familyName = best([16, 1]);
  const subfamilyName = best([17, 2]);
  const fullName = best([4]);
  const postScriptName = best([6]);
  if (!familyName || !postScriptName) {
    throw new Error(
      `${fileName}: نام خانواده یا PostScript فونت قابل خواندن نیست؛ فایل TTF اصلی را بررسی کن.`
    );
  }

  const fsType = os2Table && os2Table.length >= 10 ? bytes.readUInt16BE(os2Table.offset + 8) : 0;
  const aliases = [
    ...new Set(
      [familyName, subfamilyName, fullName, postScriptName, path.parse(fileName).name].filter(
        Boolean
      )
    ),
  ];

  return { fileName, familyName, subfamilyName, fullName, postScriptName, fsType, aliases };
}

export function normalizeFontName(value: string): string {
  return normalizeFontText(value);
}

export function isFontEmbeddingRestricted(fsType: number): boolean {
  return (fsType & 0x0002) !== 0 || (fsType & 0x0200) !== 0;
}
