export function maskPhoneNumber(phone: string): string {
  if (!phone) return "";
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length >= 4) {
    return `*${cleaned.slice(-2)}●●`;
  }
  return phone;
}
