import { access, copyFile, mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import decompress from 'woff2-encoder/decompress';
import {
  isFontEmbeddingRestricted,
  normalizeFontName,
  readTrueTypeFontMetadata,
  type TrueTypeFontMetadata,
} from './font-metadata';
import { runPdfCommand } from './pdf-process';

const TEMPLATE_FONTS = ['B Nazanin', 'B Titr', 'B Arshia'] as const;
const MAC_TEMPLATE_FONT_FILES = [
  { templateFamily: 'B Nazanin', fileName: 'B-NAZANIN.TTF' },
  { templateFamily: 'B Titr', fileName: 'B Titr Bold_0.ttf' },
  { templateFamily: 'B Arshia', fileName: 'B Arshia_0.ttf' },
] as const;
const PROJECT_PDF_FONT_DIRECTORY = path.join(
  'src',
  'features',
  'preinvoice',
  'assets',
  'fonts',
  'pdf'
);
const FALLBACK_FONT_FAMILY = 'Sahel FD';
const FONT_DIRECTORY_RELATIVE_PATH = 'sahel-fd';

export interface PdfFontEnvironment {
  /** Maps each family in the XLSX template to the exact family name stored inside its TTF. */
  fontFamilies?: Record<string, string>;
  /** Font names from TTF metadata, used to verify the PDF font dictionary. */
  fontVerificationNames?: Record<string, string[]>;
  /** Real style of the supplied face; important for Bold-only legacy fonts. */
  fontFaceStyles?: Record<string, { bold?: boolean; italic?: boolean }>;
  /** Fontconfig environment, used for isolated Linux fallback fonts. */
  env?: NodeJS.ProcessEnv;
}

interface PreparedFontFile {
  fileName: string;
  bytes: Uint8Array;
}

async function readMacFontProfile(): Promise<unknown> {
  const result = await runPdfCommand('/usr/sbin/system_profiler', ['SPFontsDataType', '-json'], {
    timeoutMs: 30_000,
    timeoutMessage: 'بررسی فونت‌های macOS بیش از حد طول کشید.',
  });

  try {
    return JSON.parse(result.stdout) as unknown;
  } catch {
    throw new Error(
      'فهرست فونت‌های macOS قابل خواندن نبود. برنامه را دوباره اجرا کن و مطمئن شو فونت‌ها در Font Book فعال هستند.'
    );
  }
}

async function loadProjectMacTemplateFonts(): Promise<
  Array<{ templateFamily: string; metadata: TrueTypeFontMetadata; sourcePath: string }>
> {
  const fontDirectory = path.join(process.cwd(), PROJECT_PDF_FONT_DIRECTORY);
  let availableFiles: string[];
  try {
    availableFiles = await readdir(fontDirectory);
  } catch {
    throw new Error(
      `پوشه فونت‌های اصلی PDF پیدا نشد: ${PROJECT_PDF_FONT_DIRECTORY}. ` +
        'سه فایل TTF را مطابق راهنمای داخل همین پوشه در آن قرار بده.'
    );
  }

  const normalizedFiles = new Map(
    availableFiles.map((fileName) => [fileName.toLocaleLowerCase('en-US'), fileName])
  );
  const loaded: Array<{
    templateFamily: string;
    metadata: TrueTypeFontMetadata;
    sourcePath: string;
  }> = [];
  const missing: string[] = [];

  for (const font of MAC_TEMPLATE_FONT_FILES) {
    const actualFileName = normalizedFiles.get(font.fileName.toLocaleLowerCase('en-US'));
    if (!actualFileName) {
      missing.push(font.fileName);
      continue;
    }

    const sourcePath = path.join(fontDirectory, actualFileName);
    const bytes = new Uint8Array(await readFile(sourcePath));
    const metadata = readTrueTypeFontMetadata(bytes, actualFileName);
    if (isFontEmbeddingRestricted(metadata.fsType)) {
      throw new Error(
        `مجوز فونت ${metadata.familyName} جاسازی در PDF را محدود کرده است (OS/2 fsType=${metadata.fsType}). ` +
          'برای PDF باید نسخه‌ای از فونت را داشته باشی که مجوز Print/Preview یا Installable Embedding داشته باشد.'
      );
    }
    loaded.push({ templateFamily: font.templateFamily, metadata, sourcePath });
  }

  if (missing.length > 0) {
    throw new Error(
      `فایل‌های فونت PDF ناقص هستند. این فایل‌ها را در ${PROJECT_PDF_FONT_DIRECTORY} قرار بده: ${missing.join('، ')}`
    );
  }

  return loaded;
}

function profileContainsFont(profile: unknown, metadata: TrueTypeFontMetadata): boolean {
  const profileText = normalizeFontName(JSON.stringify(profile));
  // A family-only match is not sufficient. For example, macOS may already
  // list a regular B Titr face even though the project supplies B Titr Bold.
  // Require the exact full/PostScript face before deciding it is installed.
  const exactFaceNames = [metadata.fullName, metadata.postScriptName]
    .map(normalizeFontName)
    .filter((name) => name.length >= 5);
  return exactFaceNames.some((name) => profileText.includes(name));
}

function getFaceStyle(
  templateFamily: string,
  metadata: TrueTypeFontMetadata
): { bold?: boolean; italic?: boolean } {
  const style = normalizeFontName(metadata.subfamilyName);
  const filename = normalizeFontName(metadata.fileName);
  const isKnownBoldTitrFace =
    normalizeFontName(templateFamily) === normalizeFontName('B Titr') &&
    filename.includes(normalizeFontName('B Titr Bold'));
  return {
    ...(style.includes('bold') || isKnownBoldTitrFace ? { bold: true } : {}),
    ...(style.includes('italic') ? { italic: true } : {}),
  };
}

async function installProjectFontsForMac(
  fonts: Array<{ metadata: TrueTypeFontMetadata; sourcePath: string }>
): Promise<void> {
  let profile = await readMacFontProfile();
  const missingFonts = fonts.filter(({ metadata }) => !profileContainsFont(profile, metadata));
  if (missingFonts.length === 0) return;

  const userFontDirectory = path.join(homedir(), 'Library', 'Fonts');
  await mkdir(userFontDirectory, { recursive: true });
  await Promise.all(
    missingFonts.map(({ metadata, sourcePath }) => {
      const safeName = metadata.fileName.replace(/[^a-zA-Z0-9._-]+/g, '-');
      return copyFile(sourcePath, path.join(userFontDirectory, `PreInvoice-${safeName}`));
    })
  );

  await refreshMacFontDatabase();
  profile = await readMacFontProfile();
  const stillMissing = fonts.filter(({ metadata }) => !profileContainsFont(profile, metadata));
  if (stillMissing.length > 0) {
    throw new Error(
      `macOS هنوز این فونت‌ها را از پوشه پروژه شناسایی نکرده است: ${stillMissing
        .map(({ metadata }) => metadata.familyName)
        .join('، ')}. ` +
        'فرمان pnpm fonts:install را اجرا کن، فونت‌ها را در Font Book فعال کن و LibreOffice را کامل ببند و دوباره باز کن.'
    );
  }
}

async function resolveLibreOfficeBundleFontDirectory(): Promise<string> {
  const candidates = [
    process.env.LIBREOFFICE_PATH,
    '/Applications/LibreOffice.app/Contents/MacOS/soffice',
    '/Applications/LibreOfficeDev.app/Contents/MacOS/soffice',
  ].filter((candidate): candidate is string => Boolean(candidate));

  for (const candidate of candidates) {
    try {
      await access(candidate);
      const resolved = await realpath(candidate).catch(() => candidate);
      const match = resolved.replaceAll('\\', '/').match(/^(.*?\.app)\/Contents\/MacOS\/soffice$/i);
      if (match?.[1]) {
        return path.join(match[1], 'Contents', 'Resources', 'fonts', 'truetype');
      }
    } catch {
      // Try the next application path.
    }
  }

  throw new Error(
    'برنامه LibreOffice در مسیر استاندارد مک پیدا نشد. مقدار LIBREOFFICE_PATH را در .env.local بررسی کن.'
  );
}

async function verifyLibreOfficeBundleFonts(
  fonts: Array<{ metadata: TrueTypeFontMetadata; sourcePath: string }>
): Promise<string> {
  const directory = await resolveLibreOfficeBundleFontDirectory();
  const missing: string[] = [];
  for (const font of fonts) {
    const filePath = path.join(directory, font.metadata.fileName);
    try {
      await access(filePath);
    } catch {
      missing.push(font.metadata.fileName);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      'نسخه headless در LibreOffice 26.8 روی macOS ممکن است فونت‌های Font Book را نبیند. ' +
        `این فایل‌ها باید داخل منابع خود LibreOffice باشند: ${directory}\n` +
        `ابتدا pnpm fonts:install را اجرا کن. اگر مجوز نوشتن نداشتی، دستورهای sudo نمایش‌داده‌شده را اجرا کن. ` +
        `فونت‌های کمبود: ${missing.join('، ')}`
    );
  }

  return directory;
}

async function resolveMacTemplateFontFamilies(): Promise<PdfFontEnvironment> {
  const projectFonts = await loadProjectMacTemplateFonts();
  await installProjectFontsForMac(projectFonts);
  const libreOfficeFontDirectory = await verifyLibreOfficeBundleFonts(projectFonts);
  console.info('[PreInvoice PDF] LibreOffice bundled font directory:', libreOfficeFontDirectory);

  const fontFamilies: Record<string, string> = {};
  const fontVerificationNames: Record<string, string[]> = {};
  const fontFaceStyles: Record<string, { bold?: boolean; italic?: boolean }> = {};
  for (const { templateFamily, metadata } of projectFonts) {
    // Use the canonical family recorded in the supplied TTF, not the filename
    // and not a guessed alias returned by Font Book.
    fontFamilies[templateFamily] = metadata.familyName;
    fontVerificationNames[metadata.familyName] = metadata.aliases;
    fontFaceStyles[templateFamily] = getFaceStyle(templateFamily, metadata);
  }
  return { fontFamilies, fontVerificationNames, fontFaceStyles };
}

async function refreshMacFontDatabase(): Promise<void> {
  const atsutilPath = [
    '/System/Library/Frameworks/ApplicationServices.framework/Frameworks/ATS.framework',
    '/Support/atsutil',
  ].join('');

  try {
    await access(atsutilPath);
    await runPdfCommand(atsutilPath, ['databases', '-removeUser'], {
      timeoutMs: 15_000,
      timeoutMessage: 'به‌روزرسانی فهرست فونت‌های macOS بیش از حد طول کشید.',
    });
  } catch {
    // macOS may refresh its font database automatically; do not install a substitute.
  }
}

async function getFontconfigMatch(
  fontFamily: string,
  env?: NodeJS.ProcessEnv
): Promise<string | null> {
  try {
    const result = await runPdfCommand('fc-match', ['-f', '%{family}', fontFamily], {
      timeoutMs: 8_000,
      timeoutMessage: 'بررسی فونت سیستم انجام نشد.',
      env,
    });
    return result.stdout.trim();
  } catch {
    return null;
  }
}

async function detectLinuxOriginalTemplateFonts(): Promise<boolean> {
  const matches = await Promise.all(TEMPLATE_FONTS.map((font) => getFontconfigMatch(font)));
  return matches.every((match, index) => {
    const expected = TEMPLATE_FONTS[index] ?? '';
    return Boolean(match && normalizeFontName(match).includes(normalizeFontName(expected)));
  });
}

let fallbackFontsPromise: Promise<PreparedFontFile[]> | undefined;

async function loadFallbackFontsFromDisk(): Promise<PreparedFontFile[]> {
  const fontDirectory = path.join(
    process.cwd(),
    'node_modules',
    'next-persian-fonts',
    FONT_DIRECTORY_RELATIVE_PATH
  );

  try {
    const fontFiles = (await readdir(fontDirectory))
      .filter((fileName) => fileName.toLowerCase().endsWith('.woff2'))
      .sort((left, right) => left.localeCompare(right));

    if (fontFiles.length === 0) {
      throw new Error('فایل‌های WOFF2 در پوشه فونت پیدا نشدند.');
    }

    return await Promise.all(
      fontFiles.map(async (fileName) => {
        const source = new Uint8Array(await readFile(path.join(fontDirectory, fileName)));
        const bytes = new Uint8Array(await decompress(source));
        return {
          fileName: `${path.parse(fileName).name}.ttf`,
          bytes,
        };
      })
    );
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'خطای نامشخص';
    throw new Error(
      `فونت Sahel FD برای خروجی PDF آماده نشد. ` +
        `ابتدا pnpm install را اجرا کن. جزئیات: ${detail}`
    );
  }
}

async function loadFallbackFonts(): Promise<PreparedFontFile[]> {
  fallbackFontsPromise ??= loadFallbackFontsFromDisk();
  return fallbackFontsPromise;
}

function xmlEscapePath(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

async function prepareLinuxFont(
  temporaryDirectory: string,
  fontFiles: PreparedFontFile[]
): Promise<NodeJS.ProcessEnv> {
  const fontsDirectory = path.join(temporaryDirectory, 'pdf-fonts');
  const cacheDirectory = path.join(temporaryDirectory, 'font-cache');
  const configPath = path.join(temporaryDirectory, 'fonts.conf');
  await mkdir(fontsDirectory, { recursive: true });
  await mkdir(cacheDirectory, { recursive: true });
  await Promise.all(
    fontFiles.map(({ fileName, bytes }) =>
      writeFile(path.join(fontsDirectory, `PreInvoice-${fileName}`), bytes)
    )
  );

  const config = [
    '<?xml version="1.0"?>',
    '<fontconfig>',
    '  <include ignore_missing="yes">/etc/fonts/fonts.conf</include>',
    `  <dir>${xmlEscapePath(fontsDirectory)}</dir>`,
    `  <cachedir>${xmlEscapePath(cacheDirectory)}</cachedir>`,
    '</fontconfig>',
  ].join('\n');
  await writeFile(configPath, config, 'utf8');

  const environment: NodeJS.ProcessEnv = {
    ...process.env,
    FONTCONFIG_FILE: configPath,
    FONTCONFIG_PATH: path.dirname(configPath),
  };

  try {
    await access('/usr/bin/fc-cache');
    await runPdfCommand('/usr/bin/fc-cache', ['-f', fontsDirectory], {
      timeoutMs: 15_000,
      timeoutMessage: 'آماده‌سازی فونت PDF بیش از حد طول کشید.',
      env: environment,
    });
  } catch {
    // LibreOffice will still read the additional font directory via Fontconfig.
  }

  const match = await getFontconfigMatch(FALLBACK_FONT_FAMILY, environment);
  if (!match || !normalizeFontName(match).includes(normalizeFontName(FALLBACK_FONT_FAMILY))) {
    throw new Error('فونت Sahel FD برای رندر PDF توسط LibreOffice شناسایی نشد.');
  }
  return environment;
}

export async function preparePdfFontEnvironment(
  temporaryDirectory: string
): Promise<PdfFontEnvironment> {
  if (process.platform === 'darwin') {
    // On macOS, use the actual font files supplied in the project. If needed,
    // register them in the current user's Fonts folder before LibreOffice starts.
    return resolveMacTemplateFontFamilies();
  }

  if (process.platform === 'linux' && (await detectLinuxOriginalTemplateFonts())) {
    return {
      fontFamilies: Object.fromEntries(TEMPLATE_FONTS.map((font) => [font, font])),
    };
  }

  if (process.platform === 'linux') {
    const fontFiles = await loadFallbackFonts();
    return {
      fontFamilies: Object.fromEntries(TEMPLATE_FONTS.map((font) => [font, FALLBACK_FONT_FAMILY])),
      env: await prepareLinuxFont(temporaryDirectory, fontFiles),
    };
  }

  throw new Error('خروجی PDF در این سیستم‌عامل پشتیبانی نمی‌شود. از macOS یا Linux استفاده کن.');
}
