import { AdministratorResponseSchema } from './administrator.response.dto';

describe('AdministratorResponseSchema', () => {
    const validAdministrator = {
        id: '9b2d7c1e-4f3a-4e8b-a6d5-1c0f2e3d4b5a',
        email: 'admin@example.fr',
        firstName: 'Alex',
        lastName: 'Martin',
        role: 'ADMIN',
        isActive: true,
        emailVerified: true
    };

    it('accepts a valid payload', () => {
        expect(AdministratorResponseSchema.safeParse(validAdministrator).success).toBe(true);
    });

    it('requires emailVerified', () => {
        expect(
            AdministratorResponseSchema.safeParse({
                ...validAdministrator,
                emailVerified: undefined
            }).success
        ).toBe(false);
    });

    it('rejects a customer', () => {
        expect(
            AdministratorResponseSchema.safeParse({ ...validAdministrator, role: 'CUSTOMER' })
                .success
        ).toBe(false);
    });

    it('rejects an invalid e-mail', () => {
        expect(
            AdministratorResponseSchema.safeParse({ ...validAdministrator, email: 'admin' }).success
        ).toBe(false);
    });
});
