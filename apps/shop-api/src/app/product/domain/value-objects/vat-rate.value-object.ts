import { isVatRate, VAT_RATES, type VatRateValue } from '@fpm/tools';
import { DomainValidationError } from '../../../shared/domain/errors/domain-validation.error';

const RATE_LABELS = VAT_RATES.map((rate) => `${String(rate).replace('.', ',')} %`).join(', ');

/**
 * VAT rate of a product: one of the rates applicable in France (20 %, 10 %, 5,5 %, 2,1 %).
 * Order lines keep a plain Percentage: they freeze the rate at the time of purchase.
 */
export class VatRate {
    private constructor(public readonly value: VatRateValue) {}

    /**
     * @throws {DomainValidationError} If the value is not an applicable VAT rate.
     */
    static create(value: number): VatRate {
        if (!isVatRate(value)) {
            throw new DomainValidationError(
                `Le taux de TVA doit être l'un des suivants : ${RATE_LABELS}`
            );
        }

        return new VatRate(value);
    }

    equals(other: VatRate): boolean {
        return this.value === other.value;
    }
}
