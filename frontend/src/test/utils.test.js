import { describe, expect, it } from 'vitest';
import { addDaysISO, formatCurrency, nightsBetween } from '../utils/format';
import { normalizePhone, splitList, validateEmail, validatePassword, validatePhone, validateStayDates } from '../utils/validators';

describe('format helpers', () => {
  it('formats rupees the Indian way', () => {
    expect(formatCurrency(125000)).toBe('₹1,25,000');
  });

  it('adds days across month and year ends', () => {
    expect(addDaysISO('2026-12-31', 1)).toBe('2027-01-01');
    expect(nightsBetween('2026-12-30', '2027-01-02')).toBe(3);
  });
});

describe('form validation (mirrors the backend rules)', () => {
  it('checks email, phone, and password', () => {
    expect(validateEmail('asha@example.com')).toBe('');
    expect(validateEmail('asha@')).not.toBe('');
    expect(normalizePhone('+91 98765-43210')).toBe('9876543210');
    expect(validatePhone('+91 98765 43210')).toBe('');
    expect(validatePhone('12345')).not.toBe('');
    expect(validatePassword('secret123')).toBe('');
    expect(validatePassword('onlyletters')).not.toBe('');
    expect(validatePassword('short1')).not.toBe('');
  });

  it('checks stay dates', () => {
    const today = '2026-10-22';
    expect(validateStayDates('2026-10-21', '2026-10-23', today).checkIn).toMatch(/past/);
    expect(validateStayDates('2026-10-25', '2026-10-25', today).checkOut).toMatch(/after/);
    expect(validateStayDates('2026-10-25', '2026-10-27', today)).toEqual({});
  });

  it('splits comma lists', () => {
    expect(splitList(' Wi-Fi, , Bathtub ,TV')).toEqual(['Wi-Fi', 'Bathtub', 'TV']);
  });
});
