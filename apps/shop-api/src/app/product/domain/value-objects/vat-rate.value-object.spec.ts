import { DomainValidationError } from '../../../shared/domain/errors/domain-validation.error';
import { VatRate } from './vat-rate.value-object';

describe('VatRate', () => {
    it.each([20, 10, 5.5, 2.1])('accepte %p', (value) => {
        expect(VatRate.create(value).value).toBe(value);
    });

    it.each([0, 7, 19.6, 100, -5.5, Number.NaN])('rejette %p', (value) => {
        expect(() => VatRate.create(value)).toThrow(DomainValidationError);
    });

    it('cite les taux autorisés dans son message', () => {
        expect(() => VatRate.create(7)).toThrow(
            "Le taux de TVA doit être l'un des suivants : 20 %, 10 %, 5,5 %, 2,1 %"
        );
    });

    it('compare par valeur', () => {
        expect(VatRate.create(5.5).equals(VatRate.create(5.5))).toBe(true);
        expect(VatRate.create(5.5).equals(VatRate.create(20))).toBe(false);
    });
});
