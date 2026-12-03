const MONTH_ALIASES: Record<number, string[]> = {
  1: ['january', 'jan', 'يناير'],
  2: ['february', 'feb', 'فبراير'],
  3: ['march', 'mar', 'مارس'],
  4: ['april', 'apr', 'أبريل', 'ابريل'],
  5: ['may', 'مايو'],
  6: ['june', 'jun', 'يونيو', 'يونيه'],
  7: ['july', 'jul', 'يوليو', 'يوليه'],
  8: ['august', 'aug', 'أغسطس', 'اغسطس'],
  9: ['september', 'sept', 'sep', 'سبتمبر'],
  10: ['october', 'oct', 'أكتوبر', 'اكتوبر'],
  11: ['november', 'nov', 'نوفمبر'],
  12: ['december', 'dec', 'ديسمبر'],
};

export function normalizeArabicDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

export function isFlexibleDatePasscodeMatch(
  rawInput: string,
  configuredPassword: string
): boolean {
  const input = normalizeArabicDigits(rawInput).trim();
  const target = normalizeArabicDigits(configuredPassword).trim();

  if (!input || !target) return false;
  if (input === target) return true;

  const targetParts = target.split(/[/\-.\s]+/).filter(Boolean);
  const numericTarget = targetParts.every((p) => /^\d+$/.test(p));

  if (!numericTarget || targetParts.length < 2) {
    return input.toLowerCase() === target.toLowerCase();
  }

  const day = parseInt(targetParts[0], 10);
  const month = parseInt(targetParts[1], 10);
  const configuredYear = targetParts[2] ? parseInt(targetParts[2], 10) : null;

  if (Number.isNaN(day) || Number.isNaN(month) || month < 1 || month > 12) {
    return false;
  }

  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const lower = input.toLowerCase().replace(/\s+/g, ' ');

  // 1. Check natural text month formats (e.g. "12 سبتمبر", "12 sep", "sep 12")
  const monthNames = MONTH_ALIASES[month] || [];
  const hasMonthWord = monthNames.some((alias) => lower.includes(alias));
  const numberTokens = (lower.match(/\d+/g) || []).map((n) => parseInt(n, 10));

  if (hasMonthWord && numberTokens.includes(day)) {
    if (!configuredYear) return true;
    if (!numberTokens.some((n) => n >= 1900) || numberTokens.includes(configuredYear)) {
      return true;
    }
  }

  // 2. Check separated numbers (e.g. "12/9", "12-09", "12.9", "12 9", "9/12", "12/09/2003", "2003-09-12")
  if (numberTokens.length === 2) {
    const [a, b] = numberTokens;
    if ((a === day && b === month) || (a === month && b === day)) {
      return !configuredYear;
    }
  }

  if (numberTokens.length === 3) {
    const [a, b, c] = numberTokens;
    const isDayMonthYear =
      ((a === day && b === month) || (a === month && b === day)) && c >= 1900;
    const isYearMonthDay = a >= 1900 && b === month && c === day;

    if (isDayMonthYear) {
      return !configuredYear || c === configuredYear;
    }
    if (isYearMonthDay) {
      return !configuredYear || a === configuredYear;
    }
  }

  // 3. Check compact digit strings (e.g. "1209", "129", "0912", "12092003", "20030912")
  const digitsOnly = input.replace(/\D/g, '');
  if (!digitsOnly) return false;

  const compactMatches = new Set<string>([
    `${dd}${mm}`,
    `${mm}${dd}`,
    `${day}${month}`,
    `${day}${mm}`,
    `${dd}${month}`,
  ]);

  if (configuredYear) {
    const yyyy = String(configuredYear);
    compactMatches.add(`${dd}${mm}${yyyy}`);
    compactMatches.add(`${mm}${dd}${yyyy}`);
    compactMatches.add(`${yyyy}${mm}${dd}`);
  } else if (digitsOnly.length === 8) {
    // Allow 8-digit DDMMYYYY / MMDDYYYY / YYYYMMDD when no specific year is enforced
    const prefix = digitsOnly.slice(0, 4);
    const suffix = digitsOnly.slice(4, 8);
    if (
      (prefix === `${dd}${mm}` || prefix === `${mm}${dd}`) &&
      Number(suffix) >= 1900
    ) {
      return true;
    }
    if (
      Number(prefix) >= 1900 &&
      (suffix === `${mm}${dd}` || suffix === `${dd}${mm}`)
    ) {
      return true;
    }
  }

  return compactMatches.has(digitsOnly);
}
