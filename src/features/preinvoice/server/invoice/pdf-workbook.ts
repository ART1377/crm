import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const TEMPLATE_FONT_NAMES = new Set(['b nazanin', 'b titr', 'b arshia']);

function normalizeFontName(value: string): string {
  return value.toLocaleLowerCase('en-US').replace(/[^a-z0-9]/g, '');
}

function localizeDigits(value: string): string {
  // The source template stores many Persian glyphs as numeric XML entities
  // (for example, &#1662;). Never translate digits inside an entity code.
  return value.replace(/&#(?:x[0-9a-f]+|[0-9]+);|[0-9٠-٩]/gi, (token) => {
    if (token.startsWith('&#')) return token;
    if (token >= '0' && token <= '9') return PERSIAN_DIGITS[Number(token)] ?? token;
    return PERSIAN_DIGITS['٠١٢٣٤٥٦٧٨٩'.indexOf(token)] ?? token;
  });
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function setXmlAttribute(attributes: string, name: string, value: string): string {
  const pattern = new RegExp(`\\s${name}="[^"]*"`);
  return pattern.test(attributes)
    ? attributes.replace(pattern, ` ${name}="${value}"`)
    : `${attributes} ${name}="${value}"`;
}

function readNumberFormats(stylesXml: string): Map<number, string> {
  const numberFormats = new Map<number, string>([
    [0, 'General'],
    [1, '0'],
    [2, '0.00'],
    [3, '#,##0'],
    [4, '#,##0.00'],
  ]);

  const customFormats = stylesXml.match(/<numFmts\b[^>]*>([\s\S]*?)<\/numFmts>/)?.[1] ?? '';
  for (const match of customFormats.matchAll(/<numFmt\b([^>]*)\/?\s*>/g)) {
    const id = Number(match[1]?.match(/\bnumFmtId="(\d+)"/)?.[1]);
    const format = match[1]?.match(/\bformatCode="([\s\S]*?)"/)?.[1];
    if (Number.isFinite(id) && format) {
      numberFormats.set(id, format.replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
    }
  }

  return numberFormats;
}

function readStyleNumberFormats(stylesXml: string): string[] {
  const formats = readNumberFormats(stylesXml);
  const cellFormats = stylesXml.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/)?.[1] ?? '';
  const styles: string[] = [];

  for (const match of cellFormats.matchAll(/<xf\b([^>]*)\/?\s*>/g)) {
    const id = Number(match[1]?.match(/\bnumFmtId="(\d+)"/)?.[1] ?? 0);
    styles.push(formats.get(id) ?? 'General');
  }

  return styles;
}

function getNumberFormatFractionDigits(
  rawValue: string,
  numberFormat: string
): { minimum: number; maximum: number } {
  // Excel displays a numeric cell according to its number format, not the
  // precision of the underlying value. For example, 37037025.6 with #,##0
  // must be rendered as 37,037,026 in both Excel and the PDF.
  if (/^\s*general\s*$/i.test(numberFormat)) {
    const rawFraction = rawValue.match(/\.(\d+)(?:e[+-]?\d+)?$/i)?.[1] ?? '';
    const digits = Math.min(rawFraction.length, 8);
    return { minimum: digits, maximum: digits };
  }

  const sections = numberFormat.split(';');
  const sectionIndex = rawValue.trim().startsWith('-') ? 1 : 0;
  const section = sections[sectionIndex] ?? sections[0] ?? numberFormat;
  // Ignore quoted literals and escaped characters (e.g. \( in accounting
  // formats) before reading the decimal placeholders.
  const numericPattern = section.replace(/"(?:[^"]|"")*"/g, '').replace(/\\./g, '');
  const decimalPattern = numericPattern.match(/\.([0#?]+)/)?.[1] ?? '';
  const maximum = Math.min(decimalPattern.length, 8);
  const minimum = Math.min((decimalPattern.match(/0/g) ?? []).length, maximum);
  return { minimum, maximum };
}

function formatNumberForPdf(rawValue: string, numberFormat: string): string {
  const numericValue = Number(rawValue);
  if (!Number.isFinite(numericValue) || numericValue === 0) return '';

  const sections = numberFormat.split(';');
  const sectionIndex = numericValue < 0 ? 1 : 0;
  const activeSection = sections[sectionIndex] ?? sections[0] ?? numberFormat;
  const { minimum, maximum } = getNumberFormatFractionDigits(rawValue, numberFormat);
  const magnitude = new Intl.NumberFormat('en-US', {
    useGrouping: activeSection.includes(','),
    maximumFractionDigits: maximum,
    minimumFractionDigits: minimum,
  }).format(Math.abs(numericValue));
  const formatted =
    numericValue < 0
      ? activeSection.includes('(') && activeSection.includes(')')
        ? `(${magnitude})`
        : `-${magnitude}`
      : magnitude;

  return localizeDigits(formatted);
}

export interface PdfFontFaceStyle {
  bold?: boolean;
  italic?: boolean;
}

function ensureFontStyleElement(markup: string, tagName: 'b' | 'i'): string {
  const existing = new RegExp(`<${tagName}\\b[^>]*/>`);
  if (existing.test(markup)) {
    return markup.replace(existing, `<${tagName} val="1"/>`);
  }

  // Keep the OOXML CT_Font child order valid: name, charset, family, b, i,
  // then color/size and the remaining optional properties.
  const insertionPoint = markup.search(/<(?:color|sz|u|vertAlign|scheme)\b/);
  const index = insertionPoint >= 0 ? insertionPoint : markup.lastIndexOf('</font>');
  if (index < 0) return markup;
  return `${markup.slice(0, index)}<${tagName} val="1"/>${markup.slice(index)}`;
}

function applyFontFaceStyle(fontMarkup: string, style: PdfFontFaceStyle | undefined): string {
  if (!style) return fontMarkup;
  let result = fontMarkup;
  if (style.bold) result = ensureFontStyleElement(result, 'b');
  if (style.italic) result = ensureFontStyleElement(result, 'i');
  return result;
}

/**
 * Map template family names to the actual families in the supplied TTF files.
 * Some legacy Persian fonts (notably B Titr) are distributed as a Bold-only
 * face while the original XLSX font record does not carry an OOXML <b/> flag.
 * LibreOffice then asks Fontconfig/CoreText for a regular face, substitutes a
 * different font, and the expected B Titr face never appears in the PDF.
 * Apply the face's real subfamily style in the PDF-only workbook.
 */
function replaceFontFamilies(
  stylesXml: string,
  fontFamilies: Record<string, string>,
  fontFaceStyles: Record<string, PdfFontFaceStyle> = {}
): string {
  const familyMap = new Map(
    Object.entries(fontFamilies).map(([source, target]) => [normalizeFontName(source), target])
  );
  const styleMap = new Map(
    Object.entries(fontFaceStyles).map(([source, style]) => [normalizeFontName(source), style])
  );

  return stylesXml.replace(
    /<fonts\b([^>]*)>([\s\S]*?)<\/fonts>/,
    (_block, attributes: string, fonts: string) => {
      const updatedFonts = fonts.replace(/<font\b[\s\S]*?<\/font>/g, (fontMarkup: string) => {
        const nameTag = fontMarkup.match(/<name\b[^>]*(?:\/>|>[\s\S]*?<\/name>)/)?.[0];
        const currentName = nameTag?.match(/\bval="([^"]*)"/)?.[1];
        if (!currentName || !TEMPLATE_FONT_NAMES.has(currentName.trim().toLowerCase())) {
          return fontMarkup;
        }

        let updatedMarkup = fontMarkup;
        const resolvedFamily = familyMap.get(normalizeFontName(currentName));
        if (resolvedFamily && resolvedFamily !== currentName && nameTag) {
          const nextNameTag = nameTag.replace(
            /\bval="[^"]*"/,
            `val="${escapeXml(resolvedFamily)}"`
          );
          updatedMarkup = updatedMarkup.replace(nameTag, nextNameTag);
        }

        const faceStyle = styleMap.get(normalizeFontName(currentName));
        return applyFontFaceStyle(updatedMarkup, faceStyle);
      });
      return `<fonts${attributes}>${updatedFonts}</fonts>`;
    }
  );
}

function localizeTextNodes(xml: string): string {
  return xml.replace(
    /(<t\b[^>]*>)([\s\S]*?)(<\/t>)/g,
    (_match, opening: string, text: string, closing: string) => {
      return `${opening}${localizeDigits(text)}${closing}`;
    }
  );
}

function decodeXmlText(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (entity) => {
    const namedEntities: Record<string, string> = {
      '&amp;': '&',
      '&lt;': '<',
      '&gt;': '>',
      '&quot;': '"',
      '&apos;': "'",
    };
    const named = namedEntities[entity.toLowerCase()];
    if (named !== undefined) return named;

    const hexadecimal = entity.match(/^&#x([0-9a-f]+);$/i)?.[1];
    const decimal = entity.match(/^&#(\d+);$/)?.[1];
    const codePoint = Number.parseInt(hexadecimal ?? decimal ?? '', hexadecimal ? 16 : 10);
    if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff) {
      return entity;
    }
    try {
      return String.fromCodePoint(codePoint);
    } catch {
      return entity;
    }
  });
}

const RTL_LETTERS_PATTERN =
  /[\u0621-\u064a\u066e-\u06d3\u06fa-\u06fc\u0750-\u077f\u08a0-\u08c9\ufb50-\ufdff\ufe70-\ufefc]/u;

function hasRtlTextWithTrailingColon(value: string): boolean {
  const decoded = decodeXmlText(value);
  return RTL_LETTERS_PATTERN.test(decoded) && /:\s*$/u.test(decoded);
}

function getTextNodeContent(markup: string): string {
  return [...markup.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((match) => match[1] ?? '').join('');
}

function getSharedStringValues(sharedStringsXml: string | undefined): string[] {
  if (!sharedStringsXml) return [];
  return [...sharedStringsXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((match) =>
    getTextNodeContent(match[1] ?? '')
  );
}

function cellHasRtlTextWithTrailingColon(
  attributes: string,
  body: string,
  sharedStrings: string[]
): boolean {
  const inlineText = getTextNodeContent(body);
  if (inlineText && hasRtlTextWithTrailingColon(inlineText)) return true;

  if (attributes.match(/\bt="s"/)) {
    const sharedStringIndex = Number(body.match(/<v\b[^>]*>(\d+)<\/v>/)?.[1]);
    const sharedString = sharedStrings[sharedStringIndex];
    return typeof sharedString === 'string' && hasRtlTextWithTrailingColon(sharedString);
  }

  return false;
}

function setRtlReadingOrder(styleMarkup: string): string {
  const selfClosing = styleMarkup.match(/^<xf\b([^>]*)\/>$/);
  if (selfClosing) {
    const attributes = setXmlAttribute(selfClosing[1] ?? '', 'applyAlignment', '1');
    return `<xf${attributes}><alignment readingOrder="2"/></xf>`;
  }

  const openTag = styleMarkup.match(/^<xf\b([^>]*)>([\s\S]*)<\/xf>$/);
  if (!openTag) return styleMarkup;

  const attributes = setXmlAttribute(openTag[1] ?? '', 'applyAlignment', '1');
  let children = openTag[2] ?? '';
  const selfClosingAlignment = children.match(/<alignment\b([^>]*)\/>/);
  if (selfClosingAlignment) {
    const alignmentAttributes = setXmlAttribute(selfClosingAlignment[1] ?? '', 'readingOrder', '2');
    children = children.replace(selfClosingAlignment[0], `<alignment${alignmentAttributes}/>`);
  } else {
    const pairedAlignment = children.match(/<alignment\b([^>]*)>([\s\S]*?)<\/alignment>/);
    if (pairedAlignment) {
      const alignmentAttributes = setXmlAttribute(pairedAlignment[1] ?? '', 'readingOrder', '2');
      children = children.replace(
        pairedAlignment[0],
        `<alignment${alignmentAttributes}>${pairedAlignment[2] ?? ''}</alignment>`
      );
    } else {
      const alignment = '<alignment readingOrder="2"/>';
      const insertionPoint = children.search(/<(?:protection|extLst)\b/);
      children =
        insertionPoint >= 0
          ? `${children.slice(0, insertionPoint)}${alignment}${children.slice(insertionPoint)}`
          : `${children}${alignment}`;
    }
  }

  return `<xf${attributes}>${children}</xf>`;
}

/**
 * LibreOffice does not consistently infer cell text direction from the sheet's
 * rightToLeft view flag. Explicit readingOrder is required for punctuation at
 * the end of Persian labels (for example, "شماره اقتصادی :"). Clone only the
 * styles used by RTL text cells ending in a colon; other cells and the
 * downloadable Excel file remain untouched.
 */
function applyRtlReadingOrder(
  sheetXml: string,
  stylesXml: string,
  sharedStringsXml: string | undefined
): { sheetXml: string; stylesXml: string } {
  const cellFormatsMatch = stylesXml.match(/<cellXfs\b([^>]*)>([\s\S]*?)<\/cellXfs>/);
  if (!cellFormatsMatch) return { sheetXml, stylesXml };

  const originalCellFormats = [
    ...(cellFormatsMatch[2] ?? '').matchAll(/<xf\b(?:[^>]*\/>|[^>]*>[\s\S]*?<\/xf>)/g),
  ].map((match) => match[0]);
  if (originalCellFormats.length === 0) return { sheetXml, stylesXml };

  const cellFormats = [...originalCellFormats];
  const rtlStyleIds = new Map<number, number>();
  const sharedStrings = getSharedStringValues(sharedStringsXml);

  const updatedSheetXml = sheetXml.replace(
    /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,
    (cellMarkup, attributes: string, body?: string) => {
      if (body === undefined || !cellHasRtlTextWithTrailingColon(attributes, body, sharedStrings)) {
        return cellMarkup;
      }

      const originalStyleId = Number(attributes.match(/\bs="(\d+)"/)?.[1] ?? 0);
      const currentStyle = cellFormats[originalStyleId];
      if (!currentStyle) return cellMarkup;

      let rtlStyleId = rtlStyleIds.get(originalStyleId);
      if (rtlStyleId === undefined) {
        const hasRtlReadingOrder = /<alignment\b[^>]*\breadingOrder="2"/.test(currentStyle);
        if (hasRtlReadingOrder) {
          rtlStyleId = originalStyleId;
        } else {
          rtlStyleId = cellFormats.length;
          cellFormats.push(setRtlReadingOrder(currentStyle));
        }
        rtlStyleIds.set(originalStyleId, rtlStyleId);
      }

      if (rtlStyleId === originalStyleId) return cellMarkup;
      const updatedAttributes = setXmlAttribute(attributes, 's', String(rtlStyleId));
      return `<c${updatedAttributes}>${body}</c>`;
    }
  );

  if (cellFormats.length === originalCellFormats.length) {
    return { sheetXml: updatedSheetXml, stylesXml };
  }

  const updatedCellXfsAttributes = setXmlAttribute(
    cellFormatsMatch[1] ?? '',
    'count',
    String(cellFormats.length)
  );
  const updatedCellXfs = `<cellXfs${updatedCellXfsAttributes}>${cellFormats.join('')}</cellXfs>`;
  const updatedStylesXml = stylesXml.replace(cellFormatsMatch[0], updatedCellXfs);

  return { sheetXml: updatedSheetXml, stylesXml: updatedStylesXml };
}

function inlineStringCell(attributes: string, value: string): string {
  const cleanAttributes = setXmlAttribute(
    attributes.replace(/\s+t="[^"]*"/g, ''),
    't',
    'inlineStr'
  );
  return `<c${cleanAttributes}><is><t xml:space="preserve">` + `${escapeXml(value)}</t></is></c>`;
}

function localizeWorksheetNumbers(sheetXml: string, styleNumberFormats: string[]): string {
  return sheetXml.replace(
    /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,
    (_cellMarkup, rawAttributes: string, rawBody?: string) => {
      let attributes = rawAttributes;
      let body = rawBody ?? '';
      const styleId = Number(attributes.match(/\bs="(\d+)"/)?.[1] ?? 0);
      const numberFormat = styleNumberFormats[styleId] ?? 'General';
      const hasFormula = /<f\b[^>]*>[\s\S]*?<\/f>/.test(body);
      const valueMatch = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);

      if (hasFormula) {
        const rawValue = valueMatch?.[1]?.trim() ?? '';
        body = body.replace(/<f\b[^>]*>[\s\S]*?<\/f>/, '');

        if (!rawValue || !Number.isFinite(Number(rawValue))) {
          body = body.replace(/<v\b[^>]*>[\s\S]*?<\/v>/, '');
          attributes = attributes.replace(/\s+t="[^"]*"/g, '');
          return body.trim()
            ? `<c${attributes}>${localizeTextNodes(body)}</c>`
            : `<c${attributes}/>`;
        }

        const formatted = formatNumberForPdf(rawValue, numberFormat);
        if (!formatted) return `<c${attributes.replace(/\s+t="[^"]*"/g, '')}/>`;

        return inlineStringCell(attributes, formatted);
      }

      if (valueMatch) {
        const rawValue = valueMatch[1]?.trim() ?? '';
        const cellType = attributes.match(/\bt="([^"]+)"/)?.[1];

        if (
          (!cellType || cellType === 'n') &&
          rawValue !== '' &&
          Number.isFinite(Number(rawValue))
        ) {
          const formatted = formatNumberForPdf(rawValue, numberFormat);
          if (!formatted) return `<c${attributes.replace(/\s+t="[^"]*"/g, '')}/>`;
          return inlineStringCell(attributes, formatted);
        }

        if (cellType === 'str') {
          const formatted = localizeDigits(rawValue);
          return inlineStringCell(attributes, formatted);
        }
      }

      return rawBody === undefined
        ? `<c${attributes}/>`
        : `<c${attributes}>${localizeTextNodes(body)}</c>`;
    }
  );
}

/**
 * Creates a PDF-only copy of the workbook. The downloadable Excel file is never
 * modified: numeric and formula cells become static Persian-digit text only in
 * this copy, preventing LibreOffice/OS locale settings from switching digits
 * back to Latin when printing.
 */
export function createPdfCompatibleWorkbook(
  workbookBytes: Uint8Array,
  fontFamilies: Record<string, string>,
  fontFaceStyles: Record<string, PdfFontFaceStyle> = {}
): Uint8Array {
  const archive = unzipSync(workbookBytes);
  const sheetBytes = archive['xl/worksheets/sheet1.xml'];
  const stylesBytes = archive['xl/styles.xml'];

  if (!sheetBytes || !stylesBytes) {
    throw new Error('ساختار فایل Excel برای تهیه PDF کامل نیست.');
  }

  let stylesXml = strFromU8(stylesBytes);
  stylesXml = replaceFontFamilies(stylesXml, fontFamilies, fontFaceStyles);

  const styleNumberFormats = readStyleNumberFormats(stylesXml);
  let sheetXml = localizeWorksheetNumbers(strFromU8(sheetBytes), styleNumberFormats);
  sheetXml = localizeTextNodes(sheetXml);

  const sharedStrings = archive['xl/sharedStrings.xml'];
  const sharedStringsXml = sharedStrings ? localizeTextNodes(strFromU8(sharedStrings)) : undefined;
  if (sharedStringsXml) archive['xl/sharedStrings.xml'] = strToU8(sharedStringsXml);

  const rtlWorkbook = applyRtlReadingOrder(sheetXml, stylesXml, sharedStringsXml);
  archive['xl/worksheets/sheet1.xml'] = strToU8(rtlWorkbook.sheetXml);
  archive['xl/styles.xml'] = strToU8(rtlWorkbook.stylesXml);

  return zipSync(archive, { level: 6 });
}

/** Returns template font families actually used by non-empty cells in the PDF-only workbook. */
export function getPdfWorkbookUsedFontFamilies(workbookBytes: Uint8Array): string[] {
  const archive = unzipSync(workbookBytes);
  const sheetBytes = archive['xl/worksheets/sheet1.xml'];
  const stylesBytes = archive['xl/styles.xml'];
  if (!sheetBytes || !stylesBytes) return [];

  const stylesXml = strFromU8(stylesBytes);
  const fontNames: string[] = [];
  for (const match of stylesXml.matchAll(/<font\b[\s\S]*?<\/font>/g)) {
    fontNames.push(match[0].match(/<name\b[^>]*\bval="([^"]*)"/)?.[1] ?? '');
  }
  const cellFormats = stylesXml.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/)?.[1] ?? '';
  const styleFontIds: number[] = [];
  for (const match of cellFormats.matchAll(/<xf\b([^>]*)\/?>/g)) {
    styleFontIds.push(Number(match[1]?.match(/\bfontId="(\d+)"/)?.[1] ?? 0));
  }
  const used = new Set<string>();
  const sheetXml = strFromU8(sheetBytes);

  sheetXml.replace(
    /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,
    (_cell: string, attributes: string, body?: string) => {
      if (!body || !/(?:<v\b[^>]*>\s*[^<]+\s*<\/v>|<t\b[^>]*>\s*[^<]+\s*<\/t>)/.test(body)) {
        return _cell;
      }
      const styleId = Number(attributes.match(/\bs="(\d+)"/)?.[1] ?? 0);
      const fontId = styleFontIds[styleId] ?? 0;
      const fontName = fontNames[fontId];
      if (fontName) used.add(fontName);
      return _cell;
    }
  );

  return [...used];
}
