import { CustomerListQuerySchema } from './customer-list.query.dto';

describe('CustomerListQuerySchema', () => {
    it.each([
        ['true', true],
        ['false', false]
    ])('reads emailVerified=%s as %s', (raw, expected) => {
        expect(CustomerListQuerySchema.parse({ emailVerified: raw })).toEqual({
            emailVerified: expected
        });
    });

    it('leaves emailVerified undefined when absent', () => {
        expect(CustomerListQuerySchema.parse({})).toEqual({});
    });

    it.each(['oui', '1', ''])('rejects emailVerified=%j', (raw) => {
        expect(CustomerListQuerySchema.safeParse({ emailVerified: raw }).success).toBe(false);
    });

    it.each([
        ['true', true],
        ['false', false]
    ])('reads isActive=%s as %s', (raw, expected) => {
        expect(CustomerListQuerySchema.parse({ isActive: raw })).toEqual({ isActive: expected });
    });

    it('reads both filters together', () => {
        expect(CustomerListQuerySchema.parse({ emailVerified: 'true', isActive: 'false' })).toEqual(
            {
                emailVerified: true,
                isActive: false
            }
        );
    });

    it.each(['oui', '1', ''])('rejects isActive=%j', (raw) => {
        expect(CustomerListQuerySchema.safeParse({ isActive: raw }).success).toBe(false);
    });
});
