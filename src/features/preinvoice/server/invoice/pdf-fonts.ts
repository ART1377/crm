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
  fontFamilies?: Record<string, string>;
  fontVerificationNames?: Record<string, string[]>;
  fontFaceStyles?: Record<string, { bold?: boolean; italic?: boolean }>;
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

/**
 * Load TTF files shipped in the project and read their real family names
 * from the metadata. Used on Linux (incl. Vercel), where we can't assume the
 * template family names match what's inside the TTF files.
 */
async function loadProjectTemplateFontsForLinux(): Promise<{
  files: PreparedFontFile[];
  verifyFamilies: string[];
  fontFamilies: Record<string, string>;
}> {
  const fontDirectory = path.join(process.cwd(), PROJECT_PDF_FONT_DIRECTORY);
  const availableFiles = await readdir(fontDirectory).catch(() => []);
  const byLower = new Map(availableFiles.map((name) => [name.toLowerCase(), name]));

  const files: PreparedFontFile[] = [];
  const verifyFamilies: string[] = [];
  const fontFamilies: Record<string, string> = {};

  for (const { fileName, templateFamily } of MAC_TEMPLATE_FONT_FILES) {
    const actual = byLower.get(fileName.toLowerCase());
    if (!actual) continue;

    const bytes = new Uint8Array(await readFile(path.join(fontDirectory, actual)));
    files.push({ fileName: actual, bytes });

    try {
      const metadata = readTrueTypeFontMetadata(bytes, actual);
      verifyFamilies.push(metadata.familyName);
      fontFamilies[templateFamily] = metadata.familyName;
    } catch (error) {
      console.warn(`[PreInvoice PDF] Could not read metadata for ${actual}:`, error);
      verifyFamilies.push(templateFamily);
      fontFamilies[templateFamily] = templateFamily;
    }
  }

  return { files, verifyFamilies, fontFamilies };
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

async function tryFcCache(fontsDirectory: string, env: NodeJS.ProcessEnv): Promise<void> {
  const candidates = ['/usr/bin/fc-cache', '/usr/local/bin/fc-cache', 'fc-cache'];
  for (const candidate of candidates) {
    try {
      await runPdfCommand(candidate, ['-f', fontsDirectory], {
        timeoutMs: 15_000,
        timeoutMessage: 'آماده‌سازی فونت PDF بیش از حد طول کشید.',
        env,
      });
      return;
    } catch {
      // Try next candidate; Fontconfig can still scan lazily without a cache.
    }
  }
  console.warn('[PreInvoice PDF] fc-cache not available; relying on Fontconfig lazy scan.');
}

async function verifyFontsRegistered(
  families: string[],
  env: NodeJS.ProcessEnv
): Promise<{ missing: string[]; log: string }> {
  // Prefer fc-list (lists every registered family). Fall back to fc-match if
  // fc-list is not installed.
  let listOutput = '';
  let listSucceeded = false;
  try {
    const result = await runPdfCommand('fc-list', [':', 'family'], {
      timeoutMs: 15_000,
      timeoutMessage: 'بررسی فونت‌های ثبت‌شده انجام نشد.',
      env,
    });
    listOutput = result.stdout;
    listSucceeded = true;
  } catch {
    listSucceeded = false;
  }

  if (listSucceeded) {
    const normalizedList = normalizeFontName(listOutput);
    const missing = families.filter(
      (family) => !normalizedList.includes(normalizeFontName(family))
    );
    return { missing, log: listOutput.slice(0, 2000) };
  }

  const missing: string[] = [];
  for (const family of families) {
    const match = await getFontconfigMatch(family, env);
    const ok = Boolean(match && normalizeFontName(match).includes(normalizeFontName(family)));
    if (!ok) missing.push(family);
  }
  return { missing, log: '(fc-list unavailable)' };
}

async function prepareLinuxFont(
  temporaryDirectory: string,
  fontFiles: PreparedFontFile[],
  verifyFamilies: string[] = [FALLBACK_FONT_FAMILY]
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

  // HOME + XDG_CACHE_HOME are writable temp dirs — needed on Vercel where
  // the default HOME may be missing or read-only.
  const environment: NodeJS.ProcessEnv = {
    ...process.env,
    HOME: temporaryDirectory,
    XDG_CACHE_HOME: cacheDirectory,
    FONTCONFIG_FILE: configPath,
    FONTCONFIG_PATH: path.dirname(configPath),
  };

  await tryFcCache(fontsDirectory, environment);

  const { missing, log } = await verifyFontsRegistered(verifyFamilies, environment);
  if (missing.length > 0) {
    console.error('[PreInvoice PDF] Font verification failed:', {
      missing,
      fontsDirectory,
      configPath,
      fcOutput: log,
    });
    throw new Error(
      `فونت‌های PDF توسط LibreOffice شناسایی نشدند: ${missing.join('، ')}. ` +
        'مطمئن شو فایل‌های TTF در assets/fonts/pdf قرار دارند و دسترسی خواندنی دارند.'
    );
  }

  return environment;
}

export async function preparePdfFontEnvironment(
  temporaryDirectory: string
): Promise<PdfFontEnvironment> {
  if (process.platform === 'darwin') {
    return resolveMacTemplateFontFamilies();
  }

  if (process.platform === 'linux') {
    // 1. System fonts already present → use them directly.
    if (await detectLinuxOriginalTemplateFonts()) {
      return {
        fontFamilies: Object.fromEntries(TEMPLATE_FONTS.map((font) => [font, font])),
      };
    }

    // 2. Project TTF files present → register them with Fontconfig (Vercel path).
    const { files, verifyFamilies, fontFamilies } = await loadProjectTemplateFontsForLinux();
    if (files.length > 0) {
      const env = await prepareLinuxFont(temporaryDirectory, files, verifyFamilies);
      return { fontFamilies, env };
    }

    // 3. Last resort → fall back to bundled Sahel FD.
    const fallbackFiles = await loadFallbackFonts();
    return {
      fontFamilies: Object.fromEntries(TEMPLATE_FONTS.map((font) => [font, FALLBACK_FONT_FAMILY])),
      env: await prepareLinuxFont(temporaryDirectory, fallbackFiles, [FALLBACK_FONT_FAMILY]),
    };
  }

  throw new Error('خروجی PDF در این سیستم‌عامل پشتیبانی نمی‌شود. از macOS یا Linux استفاده کن.');
}
