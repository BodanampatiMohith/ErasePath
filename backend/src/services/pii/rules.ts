import type { PiiType } from '@prisma/client';
import type { Shape } from './shape';

export interface RuleResult {
  type: PiiType;
  confidence: number;
  reason: string;
}

export const normalize = (name: string) => name
  .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '_')
  .replace(/^_|_$/g, '');

const nameRules: [RegExp, PiiType, number][] = [
  [/(^|_)e_?mail(_|$)/, 'EMAIL', 0.9],
  [/(^|_)(phone|mobile|msisdn|tel|telephone|cell|whatsapp)(_|$)/, 'PHONE', 0.9],
  [/(^|_)(aadhaar|aadhar|ssn|passport|username|device_?id|user_?agent|token|api_?key|external_?id|licen[sc]e)(_|$)|(^|_)pan(_?(no|number))?$|(^|_)ip(_?address)?$/, 'IDENTIFIER', 0.88],
  [/(^|_)(card|iban|ifsc|upi|salary|cvv|swift)(_|$)|account_?(no|number)|(^|_)credit_?limit/, 'FINANCIAL', 0.88],
  [/(diagnosis|blood_?group|medical|allerg|prescription|(^|_)icd|medication|patient)/, 'HEALTH', 0.88],
  [/(^|_)(full_?name|first_?name|last_?name|surname|given_?name|display_?name)(_|$)|(^|_)(customer|user|billed_to|billing|contact|patient|employee|cardholder)_?name$/, 'NAME', 0.9],
  [/^name$/, 'NAME', 0.75],
  [/(^|_)(address|street|line_?[12]|postal|zip|pincode|post_?code|city|locality)(_|$)/, 'ADDRESS', 0.86],
  [/(date_of_birth|birth|(^|_)dob(_|$)|gender|religion|nationality|marital|biometric|photo)/, 'OTHER', 0.8],
  [/(^|_)(body|message|comments?|notes|feedback)$/, 'OTHER', 0.6],
];

export function ruleClassify(columnName: string, _dataType: string, shape: Shape): RuleResult | null {
  if (shape.sample_size >= 5) {
    if (shape.email_ratio >= 0.8) return { type: 'EMAIL', confidence: 0.98, reason: 'sample values match email format' };
    if (shape.phone_ratio >= 0.8) return { type: 'PHONE', confidence: 0.95, reason: 'sample values match phone format' };
    if (shape.ip_ratio >= 0.8) return { type: 'IDENTIFIER', confidence: 0.92, reason: 'sample values match IP format' };
  }

  const normalizedName = normalize(columnName);
  for (const [pattern, type, confidence] of nameRules) {
    if (pattern.test(normalizedName)) return { type, confidence, reason: `column name suggests ${type}` };
  }
  return null;
}