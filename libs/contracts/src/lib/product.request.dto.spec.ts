import { ProductRequestSchema } from './product.request.dto';

const body = {
    name: 'Pommes Golden',
    price: 3.5,
    vatRate: 5.5,
    stock: 20,
    minStock: 5,
    producerId: 'a3bb189e-8bf9-4888-9912-ace4e6543002',
    categoryId: 'b3bb189e-8bf9-4888-9912-ace4e6543002',
    image: 'https://example.com/images/pommes.jpg',
};

describe('ProductRequestSchema', () => {
    it('accepts a body without unit nor content', () => {
        expect(ProductRequestSchema.safeParse(body).success).toBe(true);
    });

    it('accepts a lot with its content, and a dozen without item size', () => {
        const lot = {
            ...body,
            unit: 'LOT',
            content: { itemCount: 4, itemSize: { amount: 125, unit: 'g' } },
        };
        const dozen = { ...body, unit: 'DOUZAINE', content: { itemCount: 12 } };

        expect(ProductRequestSchema.safeParse(lot).success).toBe(true);
        expect(ProductRequestSchema.safeParse(dozen).success).toBe(true);
    });

    it.each([
        { ...body, price: 'cher' },
        { ...body, producerId: 'p-1' },
        { ...body, unit: 'GRAMME' },
        { ...body, content: { itemCount: 1, itemSize: { amount: 1, unit: 'cl' } } },
        { ...body, name: undefined },
    ])('rejects %p', (invalid) => {
        expect(ProductRequestSchema.safeParse(invalid).success).toBe(false);
    });
});
