import { categoryLabel, formatMoney, formatPrice } from './format';

describe('formatPrice', () => {
  it('formats whole rupees without decimals', () => {
    expect(formatPrice(1499)).toBe('₹1,499');
  });

  it('keeps paise when present', () => {
    expect(formatPrice(49.5)).toBe('₹49.50');
  });

  it('shows free events as Free', () => {
    expect(formatPrice(0)).toBe('Free');
  });
});

describe('categoryLabel', () => {
  it('turns an enum value into a readable label', () => {
    expect(categoryLabel('CONFERENCE')).toBe('Conference');
  });
});

describe('formatMoney', () => {
  it('shows zero as an amount, not as Free', () => {
    expect(formatMoney(0)).toBe('₹0');
  });
});
