/**
 * Extracts up to 10 Indian mobile digits from user input (stripping a leading +91 or 91 if pasted).
 */
export function extractIndianPhoneDigits(value: unknown): string {
  if (typeof value !== "string") return "";
  let digits = value.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 10);
}

/**
 * Formats a phone value strictly as `+91<10digits>` (no space), or returns "" if empty.
 */
export function formatIndianPhone(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  const digits = extractIndianPhoneDigits(trimmed);
  if (digits.length === 10) return `+91${digits}`;
  // Fallback for any legacy non-10-digit values: strip whitespace around +91
  return trimmed.replace(/\s+/g, "");
}

/**
 * Validates that a phone input contains exactly 10 Indian mobile digits (with or without +91 prefix).
 */
export function isValidPhoneNumber(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length === 10 || (digits.length === 12 && digits.startsWith("91"));
}
