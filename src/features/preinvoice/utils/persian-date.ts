const PERSIAN_DATE_FORMATTER = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

function latinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

export function formatJalaliDate(date: Date): string {
  const parts = PERSIAN_DATE_FORMATTER.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? '';

  return `${part('year').padStart(4, '0')}/${part('month').padStart(2, '0')}/${part('day').padStart(2, '0')}`;
}

export function formatJalaliDateDisplay(value: string): string {
  return latinDigits(value).replace(/[0-9]/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

export function parseJalaliDate(value: string): Date | undefined {
  const normalized = latinDigits(value.trim());
  const match = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(normalized);
  if (!match) return undefined;

  const jalaliYear = Number(match[1]);
  const target = `${match[1]}/${match[2]}/${match[3]}`;
  const firstPossibleDate = new Date(jalaliYear + 621, 2, 15, 12);
  const lastPossibleDate = new Date(jalaliYear + 622, 2, 25, 12);

  for (
    const candidate = new Date(firstPossibleDate);
    candidate <= lastPossibleDate;
    candidate.setDate(candidate.getDate() + 1)
  ) {
    if (formatJalaliDate(candidate) === target) return new Date(candidate);
  }

  return undefined;
}

/** Convert a stored Jalali date (YYYY/MM/DD) to the CRM date picker's Gregorian value (YYYY-MM-DD). */
export function jalaliDateToGregorianInput(value: string): string {
  const date = parseJalaliDate(value);
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Convert the CRM date picker's Gregorian value (YYYY-MM-DD) back to the stored Jalali format. */
export function gregorianInputToJalaliDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return '';
  const [, year, month, day] = match;
  return formatJalaliDate(new Date(Number(year), Number(month) - 1, Number(day), 12));
}
