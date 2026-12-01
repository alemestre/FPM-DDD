import { CustomerListQuerySchema } from './customer-list.query.dto';

describe('CustomerListQuerySchema', () => {
    it.each([
        ['true', true],
        ['false', false],
    ])('reads emailVerified=%s as %s', (raw, expected) => {
        expect(CustomerListQuerySchema.parse({ emailVerified: raw })).toEqual({ emailVerified: expected });
    });

    it('leaves emailVerified undefined when absent', () => {
        expect(CustomerListQuerySchema.parse({})).toEqual({});
    });

    it.each(['oui', '1', ''])('rejects emailVerified=%j', (raw) => {
        expect(CustomerListQuerySchema.safeParse({ emailVerified: raw }).success).toBe(false);
    });
});
