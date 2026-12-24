import { MAX_VISIBLE_ITEMS } from '@/features/preinvoice/constants/defaults';
import type { InvoiceDraft } from '@/features/preinvoice/types/preinvoice';
import {
  calculateInvoiceTotals,
  calculateItemTotals,
} from '@/features/preinvoice/utils/calculations';
import { numberToPersianWords } from '@/features/preinvoice/utils/persian-words';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const TEMPLATE_PATH = path.join(
  process.cwd(),
  'src',
  'features',
  'preinvoice',
  'templates',
  'preinvoice-template.xlsx'
);
const ITEM_START_ROW = 20;
const ITEM_END_ROW = ITEM_START_ROW + MAX_VISIBLE_ITEMS - 1;
const TOTAL_ROW = 33;

const LAST_INVOICE_COLUMN_INDEX = 62; // BJ

function columnIndex(reference: string): number {
  const letters = reference.match(/^[A-Z]+/)?.[0] ?? '';
  let value = 0;
  for (const letter of letters) value = value * 26 + letter.charCodeAt(0) - 64;
  return value;
}

/**
 * The supplied workbook contains stray cells beyond its defined print area (BK:BS).
 * Remove those cells and trailing column definitions without hiding columns
 * after BJ. Hiding the entire unused band leaves a visible divider at the right
 * edge in some Excel versions.
 */
function trimTrailingTemplateColumns(sheetXml: string): string {
  let xml = sheetXml;

  xml = xml.replace(/<dimension\b[^>]*\bref="[^"]*"\s*\/>/, '<dimension ref="B1:BJ36"/>');

  xml = xml.replace(/<cols>([\s\S]*?)<\/cols>/, (_match, columns: string) => {
    const retained: string[] = [];
    for (const match of columns.matchAll(/<col\b[^>]*\/>/g)) {
      const tag = match[0];
      const min = Number(tag.match(/\bmin="(\d+)"/)?.[1] ?? 1);
      const max = Number(tag.match(/\bmax="(\d+)"/)?.[1] ?? min);
      if (min > LAST_INVOICE_COLUMN_INDEX) continue;
      if (max > LAST_INVOICE_COLUMN_INDEX) {
        retained.push(tag.replace(/\bmax="\d+"/, `max="${LAST_INVOICE_COLUMN_INDEX}"`));
      } else {
        retained.push(tag);
      }
    }
    return `<cols>${retained.join('')}</cols>`;
  });

  xml = xml.replace(
    /<row\b([^>]*)>([\s\S]*?)<\/row>/g,
    (_match, attributes: string, rowContent: string) => {
      const nextAttributes = attributes.replace(
        /\bspans="(\d+):(\d+)"/,
        (_span, start: string, end: string) => {
          return Number(end) > LAST_INVOICE_COLUMN_INDEX
            ? `spans="${start}:${LAST_INVOICE_COLUMN_INDEX}"`
            : `spans="${start}:${end}"`;
        }
      );
      const nextContent = rowContent.replace(/<c\b[^>]*(?:\/>|>[\s\S]*?<\/c>)/g, (cell: string) => {
        const reference = cell.match(/\br="([A-Z]+\d+)"/)?.[1];
        if (!reference) return cell;
        const letters = reference.match(/^[A-Z]+/)?.[0] ?? '';
        return columnIndex(letters) > LAST_INVOICE_COLUMN_INDEX ? '' : cell;
      });
      if (/\br="31"/.test(nextAttributes)) {
        const compactAttributes =
          nextAttributes
            .replace(/\s+ht="[^"]*"/g, '')
            .replace(/\s+hidden="[^"]*"/g, '')
            .replace(/\s+customHeight="[^"]*"/g, '') + ' ht="0" hidden="1" customHeight="1"';
        return `<row${compactAttributes}>${nextContent}</row>`;
      }
      return `<row${nextAttributes}>${nextContent}</row>`;
    }
  );

  return xml;
}

function extractXmlElements(xml: string, tagName: string): string[] {
  const elements: string[] = [];
  const openingTagPattern = new RegExp(`<${tagName}\\b`, 'g');
  const closingTag = `</${tagName}>`;
  let match: RegExpExecArray | null;

  while ((match = openingTagPattern.exec(xml)) !== null) {
    const openingEnd = xml.indexOf('>', match.index);
    if (openingEnd < 0) break;
    const openingTag = xml.slice(match.index, openingEnd + 1);

    if (/\/\s*>$/.test(openingTag)) {
      elements.push(openingTag);
      openingTagPattern.lastIndex = openingEnd + 1;
      continue;
    }

    const closingIndex = xml.indexOf(closingTag, openingEnd + 1);
    if (closingIndex < 0) break;
    const elementEnd = closingIndex + closingTag.length;
    elements.push(xml.slice(match.index, elementEnd));
    openingTagPattern.lastIndex = elementEnd;
  }

  return elements;
}

/** Reinforces the bold outer right edge of the printed item table (header + 10 item rows). */
function strengthenOuterFrame(
  sheetXml: string,
  stylesXml: string
): { sheetXml: string; stylesXml: string } {
  const borderContainer = stylesXml.match(/<borders\b([^>]*)>([\s\S]*?)<\/borders>/);
  const xfsContainer = stylesXml.match(/<cellXfs\b([^>]*)>([\s\S]*?)<\/cellXfs>/);
  if (!borderContainer || !xfsContainer)
    throw new Error('ساختار استایل‌های قالب Excel قابل اصلاح نیست.');

  const borderMarkup = borderContainer[0] ?? '';
  const borderAttributes = borderContainer[1] ?? '';
  const borderContent = borderContainer[2] ?? '';
  const xfsMarkup = xfsContainer[0] ?? '';
  const xfsAttributes = xfsContainer[1] ?? '';
  const xfsContent = xfsContainer[2] ?? '';
  if (!borderMarkup || !xfsMarkup) throw new Error('ساختار استایل‌های قالب Excel ناقص است.');

  const borderElements = extractXmlElements(borderContent, 'border');
  const xfElements = extractXmlElements(xfsContent, 'xf');
  const expectedBorderCount = Number(
    borderAttributes.match(/\bcount="(\d+)"/)?.[1] ?? borderElements.length
  );
  const expectedXfCount = Number(xfsAttributes.match(/\bcount="(\d+)"/)?.[1] ?? xfElements.length);
  if (borderElements.length !== expectedBorderCount || xfElements.length !== expectedXfCount) {
    throw new Error('تعداد استایل‌های قالب Excel با ساختار XML مطابقت ندارد.');
  }

  const nextXfs = [...xfElements];
  const addedBorders: string[] = [];
  const borderCache = new Map<number, number>();
  const styleCache = new Map<number, number>();
  let nextSheet = sheetXml;

  for (let row = 19; row <= 29; row += 1) {
    const reference = `BJ${row}`;
    const cellPattern = new RegExp(
      `<c\\b(?=[^>]*\\br="${reference}")[^>]*(?:\\/>|>[\\s\\S]*?<\\/c>)`
    );
    const cell = nextSheet.match(cellPattern)?.[0];
    if (!cell) continue;

    const styleId = Number(cell.match(/\bs="(\d+)"/)?.[1] ?? 0);
    const originalXf = nextXfs[styleId];
    if (!originalXf) continue;
    const originalBorderId = Number(originalXf.match(/\bborderId="(\d+)"/)?.[1] ?? 0);
    const originalBorder = borderElements[originalBorderId];
    if (!originalBorder) continue;
    if (/<right\b[^>]*\bstyle="medium"/.test(originalBorder)) continue;

    let nextBorderId = borderCache.get(originalBorderId);
    if (nextBorderId === undefined) {
      const outerSide = originalBorder.match(/<right\b[^>]*(?:\/>|>[\s\S]*?<\/right>)/)?.[0];
      const strongSide = outerSide
        ? outerSide.includes('style=')
          ? outerSide.replace(/\bstyle="[^"]*"/, 'style="medium"')
          : outerSide.replace(/<right\b/, '<right style="medium"')
        : '<right style="medium"><color indexed="64"/></right>';
      const nextBorder = outerSide
        ? originalBorder.replace(outerSide, strongSide)
        : originalBorder.replace('</border>', `${strongSide}</border>`);
      nextBorderId = borderElements.length + addedBorders.length;
      addedBorders.push(nextBorder);
      borderCache.set(originalBorderId, nextBorderId);
    }

    let nextStyleId = styleCache.get(styleId);
    if (nextStyleId === undefined) {
      let nextXf = originalXf.replace(/\bborderId="\d+"/, `borderId="${nextBorderId}"`);
      if (/\bapplyBorder="[^"]*"/.test(nextXf))
        nextXf = nextXf.replace(/\bapplyBorder="[^"]*"/, 'applyBorder="1"');
      else nextXf = nextXf.replace(/^<xf\b/, '<xf applyBorder="1"');
      nextStyleId = nextXfs.length;
      nextXfs.push(nextXf);
      styleCache.set(styleId, nextStyleId);
    }

    const replacedCell = /\bs="\d+"/.test(cell)
      ? cell.replace(/\bs="\d+"/, `s="${nextStyleId}"`)
      : cell.replace('<c ', `<c s="${nextStyleId}" `);
    nextSheet = nextSheet.replace(cell, replacedCell);
  }

  if (addedBorders.length === 0) return { sheetXml: nextSheet, stylesXml };

  const nextBordersContent = `${borderContent}${addedBorders.join('')}`;
  let nextStyles = stylesXml.replace(
    borderMarkup,
    `<borders${borderAttributes.replace(/\bcount="\d+"/, `count="${borderElements.length + addedBorders.length}"`)}>${nextBordersContent}</borders>`
  );
  nextStyles = nextStyles.replace(
    xfsMarkup,
    `<cellXfs${xfsAttributes.replace(/\bcount="\d+"/, `count="${nextXfs.length}"`)}>${nextXfs.join('')}</cellXfs>`
  );

  return { sheetXml: nextSheet, stylesXml: nextStyles };
}

/**
 * Excel for the web can omit the vertical edge between two adjacent merged
 * amount columns when the border exists only on one side of the merged range.
 * Add an explicit thin edge to both merged-cell anchors and their boundary
 * cells for the unit-price / gross-total divider.
 */
function reinforceAmountColumnDivider(
  sheetXml: string,
  stylesXml: string
): { sheetXml: string; stylesXml: string } {
  const borderContainer = stylesXml.match(/<borders\b([^>]*)>([\s\S]*?)<\/borders>/);
  const xfsContainer = stylesXml.match(/<cellXfs\b([^>]*)>([\s\S]*?)<\/cellXfs>/);
  if (!borderContainer || !xfsContainer) {
    throw new Error('ساختار استایل مرز ستون‌های مبلغ در قالب Excel پیدا نشد.');
  }

  const borderElements = extractXmlElements(borderContainer[2] ?? '', 'border');
  const xfElements = extractXmlElements(xfsContainer[2] ?? '', 'xf');
  const borderCount = Number(
    borderContainer[1]?.match(/\bcount="(\d+)"/)?.[1] ?? borderElements.length
  );
  const xfCount = Number(xfsContainer[1]?.match(/\bcount="(\d+)"/)?.[1] ?? xfElements.length);
  if (borderElements.length !== borderCount || xfElements.length !== xfCount) {
    throw new Error('تعداد استایل‌های مرز قالب Excel با ساختار XML مطابقت ندارد.');
  }

  const nextBorders = [...borderElements];
  const nextXfs = [...xfElements];
  const borderCache = new Map<string, number>();
  const styleCache = new Map<string, number>();
  let nextSheet = sheetXml;

  const ensureSide = (border: string, side: 'left' | 'right'): string => {
    const sidePattern = new RegExp(`<${side}\\b[^>]*(?:\\/>|>[\\s\\S]*?<\\/${side}>)`);
    const sideMarkup = `<${side} style="thin"><color indexed="64"/></${side}>`;
    if (sidePattern.test(border)) return border.replace(sidePattern, sideMarkup);
    return border.replace('</border>', `${sideMarkup}</border>`);
  };

  const ensureCellSide = (reference: string, side: 'left' | 'right') => {
    const escaped = reference.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`<c\\b(?=[^>]*\\br="${escaped}")[^>]*(?:\\/>|>[\\s\\S]*?<\\/c>)`);
    const cell = nextSheet.match(pattern)?.[0];
    if (!cell) return;

    const styleId = Number(cell.match(/\bs="(\d+)"/)?.[1] ?? 0);
    const originalXf = nextXfs[styleId];
    if (!originalXf) return;
    const cacheKey = `${styleId}:${side}`;
    let nextStyleId = styleCache.get(cacheKey);

    if (nextStyleId === undefined) {
      const borderId = Number(originalXf.match(/\bborderId="(\d+)"/)?.[1] ?? 0);
      const originalBorder = nextBorders[borderId];
      if (!originalBorder) return;
      const updatedBorder = ensureSide(originalBorder, side);
      let nextBorderId = borderCache.get(updatedBorder);
      if (nextBorderId === undefined) {
        nextBorderId = nextBorders.length;
        nextBorders.push(updatedBorder);
        borderCache.set(updatedBorder, nextBorderId);
      }

      let nextXf = /\bborderId="\d+"/.test(originalXf)
        ? originalXf.replace(/\bborderId="\d+"/, `borderId="${nextBorderId}"`)
        : originalXf.replace(/^<xf\b/, `<xf borderId="${nextBorderId}"`);
      if (/\bapplyBorder="[^"]*"/.test(nextXf)) {
        nextXf = nextXf.replace(/\bapplyBorder="[^"]*"/, 'applyBorder="1"');
      } else {
        nextXf = nextXf.replace(/^<xf\b/, '<xf applyBorder="1"');
      }
      nextStyleId = nextXfs.length;
      nextXfs.push(nextXf);
      styleCache.set(cacheKey, nextStyleId);
    }

    const updatedCell = /\bs="\d+"/.test(cell)
      ? cell.replace(/\bs="\d+"/, `s="${nextStyleId}"`)
      : cell.replace('<c ', `<c s="${nextStyleId}" `);
    nextSheet = nextSheet.replace(cell, updatedCell);
  };

  // Z:AD is the merged unit-price cell; AE:AK is the merged gross-total cell.
  // Set both sides explicitly because the web renderer is stricter than Numbers.
  for (let row = 19; row <= 29; row += 1) {
    ensureCellSide(`Z${row}`, 'right');
    ensureCellSide(`AD${row}`, 'right');
    ensureCellSide(`AE${row}`, 'left');
  }

  if (nextBorders.length === borderElements.length && nextXfs.length === xfElements.length) {
    return { sheetXml: nextSheet, stylesXml };
  }

  const nextStyles = stylesXml
    .replace(
      borderContainer[0],
      `<borders${(borderContainer[1] ?? '').replace(
        /\bcount="\d+"/,
        `count="${nextBorders.length}"`
      )}>${nextBorders.join('')}</borders>`
    )
    .replace(
      xfsContainer[0],
      `<cellXfs${(xfsContainer[1] ?? '').replace(
        /\bcount="\d+"/,
        `count="${nextXfs.length}"`
      )}>${nextXfs.join('')}</cellXfs>`
    );

  return { sheetXml: nextSheet, stylesXml: nextStyles };
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function numberToXml(value: number): string {
  if (!Number.isFinite(value)) throw new Error('مقدار عددی نامعتبر است.');
  return String(value);
}

function setCell(
  xml: string,
  reference: string,
  content: string,
  type?: 'inlineStr' | 'str'
): string {
  const safeReference = reference.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const cellPattern = new RegExp(
    `<c\\b(?=[^>]*\\br="${safeReference}")[^>]*/>|<c\\b(?=[^>]*\\br="${safeReference}")[^>]*>[\\s\\S]*?<\\/c>`
  );
  const cellMatch = xml.match(cellPattern);
  if (!cellMatch) throw new Error(`سلول ${reference} در قالب اصلی پیدا نشد.`);

  const existingCell = cellMatch[0];
  const openingTag = existingCell.match(/^<c\b[^>]*>/)?.[0];
  if (!openingTag) throw new Error(`ساختار سلول ${reference} قابل خواندن نیست.`);

  let attributes = openingTag
    .slice(2, -1)
    .replace(/\/\s*$/, '')
    .replace(/\s+t=(?:"[^"]*"|'[^']*')/g, '')
    .replace(/\s+$/, '');

  if (type) attributes += ` t="${type}"`;

  const replacement = content ? `<c ${attributes}>${content}</c>` : `<c ${attributes}/>`;

  return xml.replace(existingCell, replacement);
}

function setString(xml: string, reference: string, value: string): string {
  const content = value ? `<is><t xml:space="preserve">${escapeXml(value)}</t></is>` : '';
  return setCell(xml, reference, content, 'inlineStr');
}

function setNumber(xml: string, reference: string, value: number): string {
  return setCell(xml, reference, `<v>${numberToXml(value)}</v>`);
}

function setFormula(
  xml: string,
  reference: string,
  formula: string,
  calculatedValue: number | null
): string {
  const content =
    calculatedValue === null
      ? `<f>${escapeXml(formula)}</f><v></v>`
      : `<f>${escapeXml(formula)}</f><v>${numberToXml(calculatedValue)}</v>`;
  return setCell(xml, reference, content, calculatedValue === null ? 'str' : undefined);
}

function darkenHex(hex: string, factor = 0.78): string {
  const normalized = hex.replace('#', '');
  const channels = [0, 2, 4].map((offset) =>
    Math.round(parseInt(normalized.slice(offset, offset + 2), 16) * factor)
  );
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

function applyTemplateColor(stylesXml: string, selectedColor: string): string {
  const primary = selectedColor.toUpperCase();
  const secondary = darkenHex(selectedColor);
  const primaryPattern =
    /<fill><patternFill patternType="solid"><fgColor rgb="FF779ED7"\s*\/><bgColor indexed="64"\s*\/><\/patternFill><\/fill>/;
  const secondaryPattern =
    /<fill><patternFill patternType="solid"><fgColor theme="2" tint="[^"]*"\s*\/><bgColor indexed="64"\s*\/><\/patternFill><\/fill>/;

  if (!primaryPattern.test(stylesXml) || !secondaryPattern.test(stylesXml)) {
    throw new Error('رنگ‌های اصلی قالب قابل شناسایی نیستند؛ فایل قالب را تغییر ندهید.');
  }

  return stylesXml
    .replace(
      primaryPattern,
      `<fill><patternFill patternType="solid"><fgColor rgb="FF${primary.slice(1)}"/><bgColor indexed="64"/></patternFill></fill>`
    )
    .replace(
      secondaryPattern,
      `<fill><patternFill patternType="solid"><fgColor rgb="FF${secondary.slice(1)}"/><bgColor indexed="64"/></patternFill></fill>`
    );
}

function clearUnusedItemRows(sheetXml: string): string {
  const unusedRows = new Set([30, 31, 32]);
  const references = [...sheetXml.matchAll(/<c\b[^>]*\br="([A-Z]+)(\d+)"/g)]
    .filter((match) => unusedRows.has(Number(match[2])))
    .map((match) => `${match[1] ?? ''}${match[2] ?? ''}`);

  return references.reduce((xml, reference) => setCell(xml, reference, ''), sheetXml);
}

function setCalculationMode(workbookXml: string): string {
  const calculationTag = '<calcPr calcMode="auto" fullCalcOnLoad="1" forceFullCalc="1"/>';
  if (/<calcPr\b/.test(workbookXml)) {
    return workbookXml.replace(/<calcPr\b[^>]*\/?\s*>/, calculationTag);
  }
  if (/<extLst\b/.test(workbookXml)) {
    return workbookXml.replace(/<extLst\b/, `${calculationTag}<extLst`);
  }
  return workbookXml.replace('</workbook>', `${calculationTag}</workbook>`);
}

function setPartyCells(
  xml: string,
  party: InvoiceDraft['seller'],
  cells: {
    name: string;
    economicNumber: string;
    registrationNumber: string;
    address: string;
    postalCode: string;
    nationalId: string;
    phone?: string;
  }
): string {
  const pairs: Array<[string, string]> = [
    [cells.name, party.name],
    [cells.economicNumber, party.economicNumber],
    [cells.registrationNumber, party.registrationNumber],
    [cells.address, party.address],
    [cells.postalCode, party.postalCode],
    [cells.nationalId, party.nationalId],
  ];
  if (cells.phone) pairs.push([cells.phone, party.phone]);

  return pairs.reduce((currentXml, [reference, value]) => {
    return setString(currentXml, reference, value);
  }, xml);
}

export async function buildInvoiceWorkbook(draft: InvoiceDraft): Promise<Uint8Array> {
  if (draft.items.length > MAX_VISIBLE_ITEMS) {
    throw new Error(`قالب اصلی فقط ${MAX_VISIBLE_ITEMS} ردیف قابل‌مشاهده برای کالا دارد.`);
  }

  const templateBytes = new Uint8Array(await readFile(TEMPLATE_PATH));
  const archive = unzipSync(templateBytes);
  const sheetBytes = archive['xl/worksheets/sheet1.xml'];
  const stylesBytes = archive['xl/styles.xml'];
  const workbookBytes = archive['xl/workbook.xml'];
  const themeBytes = archive['xl/theme/theme1.xml'];

  if (!sheetBytes || !stylesBytes || !workbookBytes || !themeBytes) {
    throw new Error('فایل قالب ناقص است یا ساختار استاندارد Excel ندارد.');
  }

  let sheetXml = trimTrailingTemplateColumns(clearUnusedItemRows(strFromU8(sheetBytes)));
  const framed = strengthenOuterFrame(sheetXml, strFromU8(stylesBytes));
  const amountDivider = reinforceAmountColumnDivider(framed.sheetXml, framed.stylesXml);
  sheetXml = amountDivider.sheetXml;
  const stylesXml = applyTemplateColor(amountDivider.stylesXml, draft.color);
  const themeXml = strFromU8(themeBytes);
  const workbookXml = setCalculationMode(strFromU8(workbookBytes));

  sheetXml = setString(sheetXml, 'BC1', draft.invoiceNumber);
  sheetXml = setString(sheetXml, 'BC3', draft.issueDate);

  sheetXml = setPartyCells(sheetXml, draft.seller, {
    name: 'J7',
    economicNumber: 'AH7',
    registrationNumber: 'AY7',
    address: 'F9',
    postalCode: 'AH9',
    nationalId: 'AY9',
  });

  sheetXml = setPartyCells(sheetXml, draft.buyer, {
    name: 'J13',
    economicNumber: 'AH13',
    registrationNumber: 'AY13',
    address: 'F15',
    postalCode: 'AH15',
    nationalId: 'AY15',
    phone: 'AY17',
  });

  for (let index = 0; index < MAX_VISIBLE_ITEMS; index += 1) {
    const row = ITEM_START_ROW + index;
    const item = draft.items[index];
    const quantity = item?.quantity ?? 0;
    const unitPrice = item?.unitPrice ?? 0;
    const discount = item?.discount ?? 0;

    sheetXml = setString(sheetXml, `D${row}`, item?.code ?? '');
    sheetXml = setString(sheetXml, `G${row}`, item?.description ?? '');
    sheetXml = setString(sheetXml, `W${row}`, item?.unit ?? '');

    if (!item) {
      // Do not leave zero-valued formulas in unused item rows: the template's
      // accounting number format renders zero as a dash, not as an empty cell.
      const emptyReferences = [
        `T${row}`,
        `Z${row}`,
        `AL${row}`,
        `AE${row}`,
        `AQ${row}`,
        `AX${row}`,
        `BC${row}`,
      ];
      for (const reference of emptyReferences) {
        sheetXml = setCell(sheetXml, reference, '');
      }
      continue;
    }

    if (quantity > 0) sheetXml = setNumber(sheetXml, `T${row}`, quantity);
    else sheetXml = setCell(sheetXml, `T${row}`, '');
    if (unitPrice > 0) sheetXml = setNumber(sheetXml, `Z${row}`, unitPrice);
    else sheetXml = setCell(sheetXml, `Z${row}`, '');
    if (discount > 0) sheetXml = setNumber(sheetXml, `AL${row}`, discount);
    else sheetXml = setCell(sheetXml, `AL${row}`, '');

    const totals = calculateItemTotals(quantity, unitPrice, discount);
    const hasPriceInputs = quantity > 0 && unitPrice > 0;
    sheetXml = setFormula(
      sheetXml,
      `AE${row}`,
      `IF(OR(T${row}=0,Z${row}=0),"",Z${row}*T${row})`,
      hasPriceInputs && totals.gross !== 0 ? totals.gross : null
    );
    sheetXml = setFormula(
      sheetXml,
      `AQ${row}`,
      `IF(OR(AE${row}="",AE${row}-AL${row}=0),"",AE${row}-AL${row})`,
      hasPriceInputs && totals.net !== 0 ? totals.net : null
    );
    sheetXml = setFormula(
      sheetXml,
      `AX${row}`,
      `IF(OR(AQ${row}="",AQ${row}*10%=0),"",AQ${row}*10%)`,
      hasPriceInputs && totals.tax !== 0 ? totals.tax : null
    );
    sheetXml = setFormula(
      sheetXml,
      `BC${row}`,
      `IF(OR(AQ${row}="",AQ${row}+AX${row}=0),"",AQ${row}+AX${row})`,
      hasPriceInputs && totals.total !== 0 ? totals.total : null
    );
  }

  const invoiceTotals = calculateInvoiceTotals(draft);
  const totalFormulaCells: Array<[string, string, number]> = [
    [`AE${TOTAL_ROW}`, `SUM(AE${ITEM_START_ROW}:AK${ITEM_END_ROW})`, invoiceTotals.gross],
    [`AL${TOTAL_ROW}`, `SUM(AL${ITEM_START_ROW}:AP${ITEM_END_ROW})`, invoiceTotals.discount],
    [`AQ${TOTAL_ROW}`, `SUM(AQ${ITEM_START_ROW}:AW${ITEM_END_ROW})`, invoiceTotals.net],
    [`AX${TOTAL_ROW}`, `SUM(AX${ITEM_START_ROW}:BB${ITEM_END_ROW})`, invoiceTotals.tax],
    [`BC${TOTAL_ROW}`, `SUM(BC${ITEM_START_ROW}:BJ${ITEM_END_ROW})`, invoiceTotals.total],
  ];

  for (const [reference, formula, cachedValue] of totalFormulaCells) {
    sheetXml = setFormula(
      sheetXml,
      reference,
      `IF(${formula}=0,"",${formula})`,
      cachedValue === 0 ? null : cachedValue
    );
  }

  sheetXml = setString(
    sheetXml,
    `B${TOTAL_ROW}`,
    draft.notes ? `توضیحات: ${draft.notes}` : 'توضیحات:'
  );
  // Exported invoice amounts remain numeric in Rial; the written amount is displayed in Toman.
  sheetXml = setString(
    sheetXml,
    'AH34',
    numberToPersianWords(Math.round(invoiceTotals.total / 10), 'تومان')
  );

  const cashMark = draft.paymentCondition === 'cash' ? '☑' : '□';
  const nonCashMark = draft.paymentCondition === 'non-cash' ? '☑' : '□';
  sheetXml = setString(sheetXml, 'K34', cashMark);
  sheetXml = setString(sheetXml, 'P34', nonCashMark);

  archive['xl/worksheets/sheet1.xml'] = strToU8(sheetXml);
  archive['xl/styles.xml'] = strToU8(stylesXml);
  archive['xl/workbook.xml'] = strToU8(workbookXml);
  archive['xl/theme/theme1.xml'] = strToU8(themeXml);

  return zipSync(archive, { level: 6 });
}
