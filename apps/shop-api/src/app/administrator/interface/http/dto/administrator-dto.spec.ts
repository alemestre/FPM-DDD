import { CreateAdministratorDto } from './create-administrator.dto';
import { UpdateAdministratorSchema } from './update-administrator.dto';

const valid = {
    firstName: 'Alex',
    lastName: 'Martin',
    email: 'alex.martin@example.fr',
    isActive: true
};

describe('Administrator DTOs', () => {
    it('acceptent un corps complet', () => {
        expect(CreateAdministratorDto.schema.safeParse(valid).success).toBe(true);
    });

    it.each(['firstName', 'lastName', 'email', 'isActive'] as const)(
        'exigent %s à la création',
        (field) => {
            const body: Partial<typeof valid> = { ...valid };
            delete body[field];
            expect(CreateAdministratorDto.schema.safeParse(body).success).toBe(false);
        }
    );

    it('refusent un e-mail mal formé', () => {
        expect(CreateAdministratorDto.schema.safeParse({ ...valid, email: 'alex' }).success).toBe(
            false
        );
    });

    it('acceptent une modification partielle, et refusent les champs inconnus', () => {
        expect(UpdateAdministratorSchema.safeParse({ isActive: false }).success).toBe(true);
        expect(UpdateAdministratorSchema.safeParse({ role: 'CUSTOMER' }).success).toBe(false);
    });
});
