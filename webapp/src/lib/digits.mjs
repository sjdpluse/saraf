export function latinDigits(value) {
  return String(value ?? '').replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15));
}
