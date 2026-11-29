export function sanitizeMobileNumber(value: string) {
  return value.replace(/\D/g, "");
}
