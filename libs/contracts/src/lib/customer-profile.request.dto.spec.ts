import { CustomerProfileRequestSchema } from './customer-profile.request.dto';

describe('CustomerProfileRequestSchema', () => {
    const validProfile = {
        firstName: 'Marie',
        lastName: 'Durand',
        phone: '+33612345678',
        address: { line1: '1 rue des Lilas', postalCode: '29000', city: 'Quimper' }
    };

    it('accepts a valid payload, without id nor line2', () => {
        expect(CustomerProfileRequestSchema.safeParse(validProfile).success).toBe(true);
    });

    it('does not carry the e-mail', () => {
        const parsed = CustomerProfileRequestSchema.parse({ ...validProfile, email: 'x@y.fr' });
        expect(parsed).not.toHaveProperty('email');
    });

    it('rejects an incomplete address', () => {
        const address = { line1: '1 rue des Lilas', city: 'Quimper' };
        expect(CustomerProfileRequestSchema.safeParse({ ...validProfile, address }).success).toBe(
            false
        );
    });
});
