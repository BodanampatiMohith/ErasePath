import { describe, expect, it } from 'vitest';
import { EMPTY_SHAPE } from './shape';
import { ruleClassify } from './rules';

const classifyName = (name: string) => ruleClassify(name, 'varchar', EMPTY_SHAPE)?.type ?? null;

describe('PII name rules', () => {
  it('normalizes camel case and classifies known patterns', () => {
    expect(classifyName('customerEmail')).toBe('EMAIL');
    expect(classifyName('shipping_phone')).toBe('PHONE');
    expect(classifyName('billed_to_name')).toBe('NAME');
    expect(classifyName('postal_code')).toBe('ADDRESS');
  });

  it('keeps specific identifiers from being misclassified as addresses', () => {
    expect(classifyName('ip_address')).toBe('IDENTIFIER');
  });

  it('avoids overmatching common non-PII columns', () => {
    expect(classifyName('created_at')).toBeNull();
    expect(classifyName('user_id')).toBeNull();
  });
});