/** Sort records by their Jalali issue date, newest first. */
function jalaliDateSortKey(value: string | null | undefined): number | null {
  if (!value) return null;

  const normalized = value
    .trim()
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
  const match = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(normalized);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const maxDay = month <= 6 ? 31 : month <= 12 ? 30 : 0;

  if (month < 1 || month > 12 || day < 1 || day > maxDay) return null;

  return year * 10_000 + month * 100 + day;
}

function createdAtTimestamp(value: string | null | undefined): number {
  if (!value) return 0;
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

export function sortByJalaliIssueDate<T>(
  records: readonly T[],
  getIssueDate: (record: T) => string | null | undefined,
  getCreatedAt?: (record: T) => string | null | undefined
): T[] {
  return [...records].sort((left, right) => {
    const leftDate = jalaliDateSortKey(getIssueDate(left));
    const rightDate = jalaliDateSortKey(getIssueDate(right));

    if (leftDate !== rightDate) {
      if (leftDate === null) return 1;
      if (rightDate === null) return -1;
      return rightDate - leftDate;
    }

    return createdAtTimestamp(getCreatedAt?.(right)) - createdAtTimestamp(getCreatedAt?.(left));
  });
}
