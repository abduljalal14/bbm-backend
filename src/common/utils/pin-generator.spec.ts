import { describe, expect, it } from 'vitest';
import {
  generateBbmPin,
  generateChannelPin,
  isValidBbmPin,
} from './pin-generator.js';

describe('pin-generator', () => {
  it('generates valid 8-character uppercase hexadecimal BBM PINs', () => {
    const pin = generateBbmPin();
    expect(pin).toMatch(/^[A-F0-9]{8}$/);
    expect(isValidBbmPin(pin)).toBe(true);
  });

  it('generates valid C00XXXXXX BBM Channel PINs', () => {
    const chPin = generateChannelPin();
    expect(chPin).toMatch(/^C00[A-F0-9]{6}$/);
  });

  it('rejects malformed BBM PINs', () => {
    expect(isValidBbmPin('1234')).toBe(false);
    expect(isValidBbmPin('ZZZZZZZZ')).toBe(false);
  });
});
