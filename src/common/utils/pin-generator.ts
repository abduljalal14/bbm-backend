import { randomBytes } from 'node:crypto';

/**
 * Generates a classic 8-character uppercase hexadecimal BBM PIN (e.g. "D7A4F91C").
 */
export function generateBbmPin(): string {
  return randomBytes(4).toString('hex').toUpperCase();
}

/**
 * Generates a classic BBM Channel PIN (e.g. "C00148B9A").
 */
export function generateChannelPin(): string {
  return `C00${randomBytes(3).toString('hex').toUpperCase()}`;
}

export function isValidBbmPin(pin: string): boolean {
  return /^[A-F0-9]{8}$/.test(pin.trim().toUpperCase());
}
