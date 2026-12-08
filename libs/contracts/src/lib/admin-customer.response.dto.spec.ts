import { AdminCustomerResponseSchema } from './admin-customer.response.dto';

describe('AdminCustomerResponseSchema', () => {
    const profile = {
        id: '3f0c9a52-8a6e-4c1b-9d57-2b1e7f4a6c10',
        email: 'marie.durand@example.fr',
        firstName: 'Marie',
        lastName: 'Durand',
        phone: '+33612345678',
        address: { line1: '1 rue des Lilas', line2: '', postalCode: '29000', city: 'Quimper' }
    };
    const validCustomer = { ...profile, emailVerified: true };

    it('accepts a valid payload', () => {
        expect(AdminCustomerResponseSchema.safeParse(validCustomer).success).toBe(true);
    });

    it('requires emailVerified', () => {
        expect(AdminCustomerResponseSchema.safeParse(profile).success).toBe(false);
    });

    it('rejects an emailVerified that is not a boolean', () => {
        expect(
            AdminCustomerResponseSchema.safeParse({ ...validCustomer, emailVerified: 'true' })
                .success
        ).toBe(false);
    });
});
