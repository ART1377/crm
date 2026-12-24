import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { preparePdfFontEnvironment } from './pdf-fonts';
import { runPdfCommand } from './pdf-process';
import { createPdfCompatibleWorkbook, getPdfWorkbookUsedFontFamilies } from './pdf-workbook';

const PDF_FONT_CHECK_COMMANDS = [
  { executable: 'pdffonts', args: (pdfPath: string) => [pdfPath] },
  { executable: '/opt/homebrew/bin/pdffonts', args: (pdfPath: string) => [pdfPath] },
  { executable: '/usr/local/bin/pdffonts', args: (pdfPath: string) => [pdfPath] },
];
const TEMPLATE_FONT_NAMES = ['B Nazanin', 'B Titr', 'B Arshia'];

function normalizeFontName(value: string): string {
  return value.toLocaleLowerCase('en-US').replace(/[^a-z0-9]/g, '');
}

export class LibreOfficeUnavailableError extends Error {
  constructor() {
    super('برای ساخت PDF با کیفیت، نصب LibreOffice لازم است.');
    this.name = 'LibreOfficeUnavailableError';
  }
}

function isExecutableMissing(error: unknown): boolean {
  return error instanceof Error && /ENOENT|not found|No such file/i.test(error.message);
}

async function exportWithLibreOffice(
  workbookPath: string,
  pdfPath: string,
  outputDirectory: string,
  profileDirectory: string,
  signal: AbortSignal | undefined,
  environment: NodeJS.ProcessEnv | undefined
): Promise<Uint8Array> {
  const executableCandidates = [
    process.env.LIBREOFFICE_PATH,
    'soffice',
    'libreoffice',
    '/Applications/LibreOffice.app/Contents/MacOS/soffice',
  ].filter((candidate): candidate is string => Boolean(candidate));

  let lastError: unknown;
  for (const executable of executableCandidates) {
    try {
      await runPdfCommand(
        executable,
        [
          '--headless',
          '--nologo',
          '--nodefault',
          '--nolockcheck',
          `-env:UserInstallation=${pathToFileURL(profileDirectory).href}`,
          '--convert-to',
          'pdf:calc_pdf_Export',
          '--outdir',
          outputDirectory,
          workbookPath,
        ],
        {
          signal,
          timeoutMs: 120_000,
          timeoutMessage: 'تبدیل فایل Excel به PDF بیش از حد طول کشید.',
          env: environment,
        }
      );

      const pdfBytes = new Uint8Array(await readFile(pdfPath));
      if (pdfBytes.byteLength < 2_000 || pdfBytes[0] !== 0x25 || pdfBytes[1] !== 0x50) {
        throw new Error('LibreOffice فایل PDF معتبر تولید نکرد.');
      }
      return pdfBytes;
    } catch (error) {
      if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
        throw error;
      }
      lastError = error;
      if (!isExecutableMissing(error)) throw error;
    }
  }

  if (isExecutableMissing(lastError)) throw new LibreOfficeUnavailableError();
  throw lastError instanceof Error ? lastError : new LibreOfficeUnavailableError();
}

async function verifyEmbeddedTemplateFonts(
  pdfPath: string,
  usedFontFamilies: string[],
  fontVerificationNames: Record<string, string[]> | undefined,
  signal?: AbortSignal
): Promise<void> {
  const expectedFonts = usedFontFamilies.filter((font) =>
    TEMPLATE_FONT_NAMES.some((templateFont) =>
      normalizeFontName(font).includes(normalizeFontName(templateFont))
    )
  );
  if (expectedFonts.length === 0 || process.platform !== 'darwin') return;

  const availableFontNames = (font: string) =>
    [font, ...(fontVerificationNames?.[font] ?? [])]
      .map(normalizeFontName)
      .filter((value) => value.length >= 5);

  let verifierFound = false;
  let lastMissingVerifier: unknown;
  for (const { executable, args } of PDF_FONT_CHECK_COMMANDS) {
    try {
      const result = await runPdfCommand(executable, args(pdfPath), {
        signal,
        timeoutMs: 15_000,
        timeoutMessage: 'بررسی فونت‌های جاسازی‌شده در PDF بیش از حد طول کشید.',
      });
      verifierFound = true;
      const rows = result.stdout
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      const missing: string[] = [];
      const notEmbedded: string[] = [];

      for (const font of expectedFonts) {
        const aliases = availableFontNames(font);
        const matchingRow = rows.find((line) => {
          const normalizedRow = normalizeFontName(line);
          return aliases.some((alias) => normalizedRow.includes(alias));
        });

        if (!matchingRow) {
          missing.push(font);
          continue;
        }

        // pdffonts columns: name, type, encoding, emb, sub, uni, object, generation.
        const columns = matchingRow.split(/\s+/);
        if (columns[3]?.toLocaleLowerCase('en-US') !== 'yes') {
          notEmbedded.push(font);
        }
      }

      if (missing.length || notEmbedded.length) {
        const details = [
          missing.length ? `در فهرست فونت‌های PDF پیدا نشد: ${missing.join('، ')}` : '',
          notEmbedded.length ? `در PDF جاسازی نشده: ${notEmbedded.join('، ')}` : '',
        ]
          .filter(Boolean)
          .join('؛ ');
        const actualFonts = rows.slice(0, 20).join(' | ');
        throw new Error(
          `خروجی PDF با فونت‌های اصلی کامل نیست (${details}). ` +
            'فهرست فونت‌های واقعی PDF: ' +
            actualFonts +
            '. ' +
            'نام خانواده/وزن فونت TTF را با سبک فایل Excel تطبیق بده و pnpm fonts:install را اجرا کن.'
        );
      }
      return;
    } catch (error) {
      if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) throw error;
      if (error instanceof Error && !/ENOENT|not found|No such file/i.test(error.message)) {
        throw error;
      }
      lastMissingVerifier = error;
    }
  }

  if (!verifierFound) {
    throw new Error(
      'برای بررسی واقعی جاسازی فونت‌ها در PDF، ابزار pdffonts لازم است. آن را با دستور brew install poppler نصب کن و دوباره خروجی بگیر.'
    );
  }
  if (lastMissingVerifier instanceof Error) throw lastMissingVerifier;
}

/**
 * Convert a PDF-only copy of the exact invoice workbook. The Excel download is
 * never changed. For PDF, values/formulas are flattened to Persian-digit text
 * and the original template font families are preserved (or mapped to the exact
 * family names read from the exact TTF files supplied in the project. macOS
 * never silently falls back to Sahel FD.
 */
export async function convertWorkbookToPdf(
  workbookBytes: Uint8Array,
  baseFileName: string,
  signal?: AbortSignal
): Promise<Uint8Array> {
  const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), 'preinvoice-pdf-'));
  const profileDirectory = path.join(temporaryDirectory, 'lo-profile');
  const workbookPath = path.join(temporaryDirectory, `${baseFileName}.xlsx`);
  const pdfPath = path.join(temporaryDirectory, `${baseFileName}.pdf`);

  try {
    const requestedFontFamilies = getPdfWorkbookUsedFontFamilies(workbookBytes);
    const needsOriginalTemplateFonts = requestedFontFamilies.some((font) =>
      TEMPLATE_FONT_NAMES.some((templateFont) =>
        normalizeFontName(font).includes(normalizeFontName(templateFont))
      )
    );
    // The output is based on the company's original workbook and preserves
    // its supplied Persian font families.
    const fontEnvironment = needsOriginalTemplateFonts
      ? await preparePdfFontEnvironment(temporaryDirectory)
      : {};
    if (process.platform === 'darwin' && needsOriginalTemplateFonts) {
      console.info(
        '[PreInvoice PDF] Using macOS template font families:',
        fontEnvironment.fontFamilies
      );
      console.info(
        '[PreInvoice PDF] Applying font face styles from bundled TTF metadata:',
        fontEnvironment.fontFaceStyles
      );
    }
    const pdfWorkbook = createPdfCompatibleWorkbook(
      workbookBytes,
      fontEnvironment.fontFamilies ?? {},
      fontEnvironment.fontFaceStyles ?? {}
    );
    const usedFontFamilies = getPdfWorkbookUsedFontFamilies(pdfWorkbook);
    await writeFile(workbookPath, pdfWorkbook);

    const pdfBytes = await exportWithLibreOffice(
      workbookPath,
      pdfPath,
      temporaryDirectory,
      profileDirectory,
      signal,
      fontEnvironment.env
    );
    await verifyEmbeddedTemplateFonts(
      pdfPath,
      usedFontFamilies,
      fontEnvironment.fontVerificationNames,
      signal
    );
    return pdfBytes;
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}
