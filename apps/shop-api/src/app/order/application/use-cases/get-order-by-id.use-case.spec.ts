import type { OrderRepository } from '../../domain/order.repository';
import { PostalAddress } from '../../../shared/domain/value-objects/postal-address.value-object';
import { OrderContact } from '../../domain/order-contact.value-object';
import { OrderLine } from '../../domain/order-line.value-object';
import { GetOrderByIdUseCase } from './get-order-by-id.use-case';
import { Order } from '../../domain/order.entity';
import { NotFoundException } from '@nestjs/common';

jest.mock('uuid', () => ({
    v4: jest.fn(() => '12345678-1234-4123-8123-123456789abc'),
    validate: jest.fn(() => true)
}));

const ORDER_ID = '12345678-1234-4123-8123-123456789abc';
const CUSTOMER_ID = '3f0c9a52-8a6e-4c1b-9d57-2b1e7f4a6c10';

const placeOrder = (customerId: string | null) =>
    Order.place({
        customerId,
        contact: OrderContact.create({
            firstName: 'Marie',
            lastName: 'Durand',
            email: 'marie@example.fr',
            phone: '0612345678'
        }),
        billingAddress: PostalAddress.create({
            line1: '1 rue des Lilas',
            postalCode: '29000',
            city: 'Quimper'
        }),
        lines: [
            OrderLine.create({
                productId: 'a3bb189e-8bf9-4888-9912-ace4e6543002',
                productName: 'Farine',
                unitPrice: 2.5,
                vatRate: 5.5,
                quantity: 1
            })
        ],
        orderedAt: new Date('2026-11-19T10:00:00Z')
    });

describe('GetOrderByIdUseCase', () => {
    let repository: jest.Mocked<OrderRepository>;
    let useCase: GetOrderByIdUseCase;

    beforeEach(() => {
        repository = {
            save: jest.fn(),
            findByCustomerId: jest.fn(),
            findAll: jest.fn(),
            update: jest.fn(),
            findById: jest.fn(),
            findOrderableProducts: jest.fn(),
            findCustomerContact: jest.fn(),
            findAdministratorRecipients: jest.fn()
        };
        useCase = new GetOrderByIdUseCase(repository);
    });

    it.each([
        ["d'un client", CUSTOMER_ID],
        ["d'un invité", null]
    ])('renvoie la commande %s', async (_case, customerId) => {
        const order = placeOrder(customerId);
        repository.findById.mockResolvedValue(order);

        await expect(useCase.execute(ORDER_ID)).resolves.toBe(order);
        expect(repository.findById).toHaveBeenCalledWith(ORDER_ID);
    });

    it("lève NotFoundException si la commande n'existe pas", async () => {
        repository.findById.mockResolvedValue(null);

        await expect(useCase.execute(ORDER_ID)).rejects.toBeInstanceOf(NotFoundException);
    });
});
