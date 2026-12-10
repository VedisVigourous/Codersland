export function isValidPhoneNumber(value: unknown): value is string {
  if (typeof value !== "string") return false;

  const number = value.trim();
  const digits = number.replace(/\D/g, "");
  return /^\+?[0-9() .-]+$/.test(number) && digits.length >= 7 && digits.length <= 15;
}
