import { isVatRate, VAT_RATES } from './vat-rate';

describe('isVatRate', () => {
    it.each([...VAT_RATES])('accepts %p', (rate) => {
        expect(isVatRate(rate)).toBe(true);
    });

    it.each([0, 7, 19.6, 100, -5.5, Number.NaN])('rejects %p', (rate) => {
        expect(isVatRate(rate)).toBe(false);
    });
});
