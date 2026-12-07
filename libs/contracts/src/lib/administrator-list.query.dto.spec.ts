import { AdministratorListQuerySchema } from './administrator-list.query.dto';

describe('AdministratorListQuerySchema', () => {
    it.each([
        [{}, {}],
        [{ isActive: 'true' }, { isActive: true }],
        [{ isActive: 'false' }, { isActive: false }],
    ])('lit %p', (query, expected) => {
        expect(AdministratorListQuerySchema.parse(query)).toEqual(expected);
    });

    it.each(['1', 'yes', ''])('refuse isActive=%p', (isActive) => {
        expect(AdministratorListQuerySchema.safeParse({ isActive }).success).toBe(false);
    });
});
