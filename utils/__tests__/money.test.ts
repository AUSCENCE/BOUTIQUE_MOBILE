import { toNumber } from '../money';

describe('toNumber', () => {
    it('passes through real numbers unchanged', () => {
        expect(toNumber(1500)).toBe(1500);
        expect(toNumber(0)).toBe(0);
    });

    it('coerces Laravel decimal-cast numeric strings', () => {
        expect(toNumber('1500.00')).toBe(1500);
        expect(toNumber('42000.00')).toBe(42000);
    });

    it('falls back to 0 for null/undefined/non-numeric values', () => {
        expect(toNumber(null)).toBe(0);
        expect(toNumber(undefined)).toBe(0);
        expect(toNumber('')).toBe(0);
        expect(toNumber('abc')).toBe(0);
    });

    it('never string-concatenates when summed (the original bug)', () => {
        const values = ['1500.00', '2000.00', '500.00'];
        const total = values.reduce((s, v) => s + toNumber(v), 0);
        expect(total).toBe(4000);
    });
});
