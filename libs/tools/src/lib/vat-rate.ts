/**
 * VAT rates applicable in France, in %. Shared by the API (domain and HTTP contract) and the storefront.
 */
export const VAT_RATES = [20, 10, 5.5, 2.1] as const;
export type VatRateValue = (typeof VAT_RATES)[number];

export const isVatRate = (value: number): value is VatRateValue =>
    VAT_RATES.some((rate) => rate === value);
