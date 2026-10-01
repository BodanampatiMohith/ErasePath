export interface Shape {
  email_ratio: number;
  phone_ratio: number;
  ip_ratio: number;
  digit_ratio: number;
  alpha_ratio: number;
  space_ratio: number;
  avg_len: number;
  distinct_ratio: number;
  sample_size: number;
}

export const EMPTY_SHAPE: Shape = {
  email_ratio: 0, phone_ratio: 0, ip_ratio: 0, digit_ratio: 0, alpha_ratio: 0,
  space_ratio: 0, avg_len: 0, distinct_ratio: 0, sample_size: 0,
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ipv4Pattern = /^\d{1,3}(\.\d{1,3}){3}$/;

const looksLikePhone = (value: string) => {
  const digits = value.replace(/\D/g, '').length;
  return /^\+?[\d\s\-()]{10,18}$/.test(value) && digits >= 10 && digits <= 15;
};

export function toText(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 19).replace('T', ' ');
  if (Buffer.isBuffer(value)) return '';
  return String(value);
}

export function shapeOf(values: string[]): Shape {
  if (values.length === 0) return EMPTY_SHAPE;
  let email = 0;
  let phone = 0;
  let ip = 0;
  let digit = 0;
  let alpha = 0;
  let space = 0;
  let length = 0;
  let characters = 0;

  for (const value of values) {
    if (emailPattern.test(value)) email++;
    if (looksLikePhone(value)) phone++;
    if (ipv4Pattern.test(value)) ip++;
    length += value.length;
    for (const character of value) {
      characters++;
      if (character >= '0' && character <= '9') digit++;
      else if (/\p{L}/u.test(character)) alpha++;
      else if (character === ' ') space++;
    }
  }

  return {
    email_ratio: email / values.length,
    phone_ratio: phone / values.length,
    ip_ratio: ip / values.length,
    digit_ratio: characters ? digit / characters : 0,
    alpha_ratio: characters ? alpha / characters : 0,
    space_ratio: characters ? space / characters : 0,
    avg_len: length / values.length,
    distinct_ratio: new Set(values).size / values.length,
    sample_size: values.length,
  };
}