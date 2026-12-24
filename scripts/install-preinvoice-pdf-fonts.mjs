import { spawnSync } from 'node:child_process';
import { access, copyFile, mkdir, readFile, readdir, realpath } from 'node:fs/promises';
import { homedir, platform } from 'node:os';
import path from 'node:path';

const projectRoot = process.cwd();
const sourceDirectory = path.join(
  projectRoot,
  'src',
  'features',
  'preinvoice',
  'assets',
  'fonts',
  'pdf'
);
const userFontDirectory = path.join(homedir(), 'Library', 'Fonts');
const fontFiles = [
  { fileName: 'B-NAZANIN.TTF', family: 'B Nazanin' },
  { fileName: 'B Titr Bold_0.ttf', family: 'B Titr' },
  { fileName: 'B Arshia_0.ttf', family: 'B Arshia' },
];

function normalize(value) {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function decodeNameRecord(bytes, platformId) {
  if (platformId === 0 || platformId === 3) {
    let value = '';
    for (let index = 0; index + 1 < bytes.length; index += 2) {
      value += String.fromCharCode(bytes.readUInt16BE(index));
    }
    return value.replaceAll('\u0000', '').trim();
  }
  return bytes.toString('latin1').trim();
}

async function readFontFaceMetadata(filePath, fileName) {
  const bytes = await readFile(filePath);
  if (bytes.length < 12) throw new Error(`${fileName}: فایل فونت معتبر نیست.`);

  const tableCount = bytes.readUInt16BE(4);
  let nameTable;
  for (let index = 0; index < tableCount; index += 1) {
    const offset = 12 + index * 16;
    if (offset + 16 > bytes.length) break;
    if (bytes.toString('ascii', offset, offset + 4) === 'name') {
      nameTable = {
        offset: bytes.readUInt32BE(offset + 8),
        length: bytes.readUInt32BE(offset + 12),
      };
      break;
    }
  }
  if (!nameTable || nameTable.offset + nameTable.length > bytes.length) {
    throw new Error(`${fileName}: جدول نام فونت پیدا نشد.`);
  }

  const count = bytes.readUInt16BE(nameTable.offset + 2);
  const storageOffset = bytes.readUInt16BE(nameTable.offset + 4);
  const names = new Map();
  for (let index = 0; index < count; index += 1) {
    const record = nameTable.offset + 6 + index * 12;
    if (record + 12 > nameTable.offset + nameTable.length) break;
    const platformId = bytes.readUInt16BE(record);
    const languageId = bytes.readUInt16BE(record + 4);
    const nameId = bytes.readUInt16BE(record + 6);
    const length = bytes.readUInt16BE(record + 8);
    const relativeOffset = bytes.readUInt16BE(record + 10);
    const from = nameTable.offset + storageOffset + relativeOffset;
    const to = from + length;
    if (to > nameTable.offset + nameTable.length || to > bytes.length) continue;
    const value = decodeNameRecord(bytes.subarray(from, to), platformId);
    if (!value) continue;
    const score =
      (platformId === 3 ? 100 : platformId === 0 ? 80 : 20) +
      (languageId === 0x0409 || languageId === 0 ? 10 : 0);
    const entries = names.get(nameId) ?? [];
    entries.push({ value, score });
    names.set(nameId, entries);
  }

  const best = (ids) => {
    for (const id of ids) {
      const entries = names.get(id);
      if (entries?.length) {
        return [...entries].sort((a, b) => b.score - a.score)[0]?.value ?? '';
      }
    }
    return '';
  };

  const familyName = best([16, 1]);
  const subfamilyName = best([17, 2]);
  const fullName = best([4]);
  const postScriptName = best([6]);
  if (!familyName || !fullName || !postScriptName) {
    throw new Error(`${fileName}: نام کامل یا PostScript فونت قابل خواندن نیست.`);
  }
  return { familyName, subfamilyName, fullName, postScriptName };
}

function readInstalledFonts() {
  const systemProfilerPath = '/usr/sbin/system_profiler';
  const result = spawnSync(systemProfilerPath, ['SPFontsDataType', '-json'], {
    encoding: 'utf8',
    timeout: 45_000,
    maxBuffer: 64 * 1024 * 1024,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  if (result.error) {
    throw new Error(`خواندن فهرست فونت‌های نصب‌شده macOS ناموفق بود: ${result.error.message}`);
  }
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    throw new Error(
      `system_profiler نتوانست فهرست فونت‌ها را بخواند${detail ? `: ${detail}` : '.'}`
    );
  }

  try {
    // Keep the complete profile as text so the exact full and PostScript names
    // can be matched regardless of the JSON key casing used by macOS versions.
    return JSON.stringify(JSON.parse(result.stdout));
  } catch {
    throw new Error(
      'خروجی system_profiler برای فهرست فونت‌ها JSON معتبر نبود. یک بار مک را راه‌اندازی مجدد کن و دوباره تلاش کن.'
    );
  }
}

function profileContainsExactFace(profileText, metadata) {
  const normalizedProfile = normalize(profileText);
  return [metadata.fullName, metadata.postScriptName]
    .map(normalize)
    .some((name) => name.length >= 5 && normalizedProfile.includes(name));
}

function refreshFontDatabase() {
  const atsutilPath = [
    '/System/Library/Frameworks/ApplicationServices.framework/Frameworks/ATS.framework',
    '/Support/atsutil',
  ].join('');
  const refresh = spawnSync(atsutilPath, ['databases', '-removeUser'], {
    encoding: 'utf8',
    timeout: 20000,
    stdio: 'pipe',
  });
  if (refresh.error) {
    console.warn(
      'macOS پایگاه فونت را هنگام شروع برنامه دوباره اسکن می‌کند؛ atsutil در دسترس نبود.'
    );
  }
}

async function readConfiguredLibreOfficePath() {
  if (process.env.LIBREOFFICE_PATH) return process.env.LIBREOFFICE_PATH;

  for (const envFile of ['.env.local', '.env']) {
    try {
      const content = await readFile(path.join(projectRoot, envFile), 'utf8');
      const line = content.match(/^\s*(?:export\s+)?LIBREOFFICE_PATH\s*=\s*(.*?)\s*$/m)?.[1];
      if (line) return line.replace(/^['"]|['"]$/g, '').trim();
    } catch {
      // Optional environment file.
    }
  }
  return undefined;
}

async function findLibreOfficeBundle() {
  const configuredPath = await readConfiguredLibreOfficePath();
  const candidates = [
    configuredPath,
    '/Applications/LibreOffice.app/Contents/MacOS/soffice',
    '/Applications/LibreOfficeDev.app/Contents/MacOS/soffice',
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      await access(candidate);
      const resolved = await realpath(candidate).catch(() => candidate);
      const normalized = resolved.replaceAll('\\', '/');
      const match = normalized.match(/^(.*?\.app)\/Contents\/MacOS\/soffice$/i);
      if (match?.[1]) return { appPath: match[1], executablePath: resolved };
    } catch {
      // Try the next known application path.
    }
  }

  return null;
}

async function installFontsIntoLibreOfficeBundle(fonts) {
  const bundle = await findLibreOfficeBundle();
  if (!bundle) {
    throw new Error(
      'مسیر برنامه LibreOffice پیدا نشد. مطمئن شو LibreOffice در /Applications نصب است ' +
        'یا LIBREOFFICE_PATH در .env.local به مسیر soffice اشاره می‌کند.'
    );
  }

  const destinationDirectory = path.join(
    bundle.appPath,
    'Contents',
    'Resources',
    'fonts',
    'truetype'
  );

  try {
    await mkdir(destinationDirectory, { recursive: true });
    for (const font of fonts) {
      const destination = path.join(destinationDirectory, font.fileName);
      const sourceBytes = await readFile(font.sourcePath);
      const existingBytes = await readFile(destination).catch(() => null);
      if (existingBytes && existingBytes.equals(sourceBytes)) {
        console.log(`  ✓ ${font.metadata.fullName} (از قبل در LibreOffice کپی شده بود)`);
        continue;
      }
      await copyFile(font.sourcePath, destination);
      console.log(`  ✓ ${font.metadata.fullName} → ${path.relative(bundle.appPath, destination)}`);
    }
  } catch (error) {
    const commands = [
      `sudo mkdir -p ${JSON.stringify(destinationDirectory)}`,
      ...fonts.map(
        ({ sourcePath, fileName }) =>
          `sudo cp ${JSON.stringify(sourcePath)} ${JSON.stringify(path.join(destinationDirectory, fileName))}`
      ),
    ].join('\n');
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `فونت‌ها در Font Book نصب هستند، اما اجازه نوشتن داخل برنامه LibreOffice داده نشد (${detail}).\n` +
        'این دستورات را یک‌بار در Terminal اجرا کن:\n\n' +
        commands +
        '\n\nسپس LibreOffice را با Cmd+Q کاملاً ببند و دوباره باز کن.'
    );
  }

  return { ...bundle, destinationDirectory };
}

async function main() {
  if (platform() !== 'darwin') {
    throw new Error('این دستور فقط روی macOS اجرا می‌شود.');
  }

  const available = await readdir(sourceDirectory).catch(() => []);
  const byLowerCase = new Map(available.map((name) => [name.toLowerCase(), name]));
  const missing = fontFiles.filter((font) => !byLowerCase.has(font.fileName.toLowerCase()));
  if (missing.length) {
    throw new Error(
      `این فایل‌ها در ${path.relative(projectRoot, sourceDirectory)} پیدا نشدند:\n` +
        missing.map((font) => `- ${font.fileName}`).join('\n')
    );
  }

  const installedBefore = readInstalledFonts();
  await mkdir(userFontDirectory, { recursive: true });
  const installedNow = [];
  const alreadyInstalled = [];
  const resolvedFonts = [];

  for (const font of fontFiles) {
    const actualName = byLowerCase.get(font.fileName.toLowerCase());
    const sourcePath = path.join(sourceDirectory, actualName);
    await access(sourcePath);
    const metadata = await readFontFaceMetadata(sourcePath, actualName);
    const alreadyPresent = profileContainsExactFace(installedBefore, metadata);

    if (!alreadyPresent) {
      const safeName = font.fileName.replace(/[^a-zA-Z0-9._-]+/g, '-');
      await copyFile(sourcePath, path.join(userFontDirectory, `PreInvoice-${safeName}`));
      installedNow.push(`${metadata.fullName} [${metadata.subfamilyName}]`);
    } else {
      alreadyInstalled.push(`${metadata.fullName} [${metadata.subfamilyName}]`);
    }
    resolvedFonts.push({ ...metadata, alreadyPresent });
  }

  if (installedNow.length) refreshFontDatabase();

  const installedAfter = readInstalledFonts();
  const unresolved = resolvedFonts.filter(
    (font) => !profileContainsExactFace(installedAfter, font)
  );

  console.log('فونت‌های پروژه (بررسی نام کامل و PostScript، نه فقط نام خانواده):');
  for (const font of alreadyInstalled) console.log(`  ✓ ${font} (نسخه دقیق از قبل نصب بود)`);
  for (const font of installedNow)
    console.log(`  ✓ ${font} (از فایل پروژه در ~/Library/Fonts ثبت شد)`);

  if (unresolved.length) {
    console.error(
      `\nاین چهره‌های دقیق هنوز در macOS قابل شناسایی نیستند: ${unresolved
        .map((font) => `${font.fullName} / ${font.postScriptName}`)
        .join('، ')}. ` +
        'Font Book را باز کن و همین فایل‌های داخل assets/fonts/pdf را نصب/فعال کن.'
    );
    process.exitCode = 1;
    return;
  }

  // LibreOffice 26.8 on macOS has a headless-only font discovery regression:
  // it can ignore fonts visible in Font Book and fall back to bundled Linux fonts.
  // Put the exact TTF files in the LibreOffice bundle's own font directory too.
  const bundle = await installFontsIntoLibreOfficeBundle(
    resolvedFonts.map((metadata, index) => ({
      metadata,
      sourcePath: path.join(
        sourceDirectory,
        byLowerCase.get(fontFiles[index].fileName.toLowerCase())
      ),
      fileName: fontFiles[index].fileName,
    }))
  );

  console.log(`\nفونت‌های PDF در منابع LibreOffice ثبت شدند: ${bundle.destinationDirectory}`);
  console.log('LibreOffice را با Cmd+Q کاملاً ببند و دوباره باز کن، سپس pnpm dev را اجرا کن.');
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
