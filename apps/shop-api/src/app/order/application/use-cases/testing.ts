import { PostalAddress } from '../../../shared/domain/value-objects/postal-address.value-object';
import { OrderContact } from '../../domain/order-contact.value-object';
import { OrderNumber } from '../../domain/order-number.value-object';
import { OrderLine } from '../../domain/order-line.value-object';
import type {
    OrderableProduct,
    OrderAdministratorRecipient,
    OrderCustomerContact
} from '../../domain/order.repository';
import { OrderRepository } from '../../domain/order.repository';
import type { OrderStatus } from '../../domain/order-status';
import { Order } from '../../domain/order.entity';

/** Shared by the use case specs that move an order through its life cycle. */
export const ORDER_ID = '1d5e7f90-2a3b-4c4d-8e5f-6a7b8c9d0e1f';
export const UNKNOWN_ORDER_ID = '7a1e2b3c-4d5e-4f60-8a9b-0c1d2e3f4a5b';
export const FLOUR_ID = 'a3bb189e-8bf9-4888-9912-ace4e6543002';
export const HONEY_ID = 'c5dd3a0b-0d1b-4aaa-8b34-cef608765224';

/** An order of 3 flours and 1 honey, in the given status. */
export const orderWithStatus = (status: OrderStatus) =>
    Order.reconstitute({
        id: ORDER_ID,
        number: OrderNumber.of('2026-11', 1),
        status,
        customerId: null,
        contact: OrderContact.create({
            firstName: 'Marie',
            lastName: 'Durand',
            email: 'marie@example.fr',
            phone: '+33612345678'
        }),
        billingAddress: PostalAddress.create({
            line1: '1 rue des Lilas',
            postalCode: '29000',
            city: 'Quimper'
        }),
        lines: [
            OrderLine.create({
                productId: FLOUR_ID,
                productName: 'Farine',
                unitPrice: 2.5,
                vatRate: 5.5,
                quantity: 3
            }),
            OrderLine.create({
                productId: HONEY_ID,
                productName: 'Miel',
                unitPrice: 8,
                vatRate: 5.5,
                quantity: 1
            })
        ],
        orderedAt: new Date('2026-11-19T10:00:00Z'),
        estimatedPickupDate: new Date('2026-11-21T00:00:00Z')
    });

export class InMemoryOrderRepository extends OrderRepository {
    readonly orders = new Map<string, Order>();
    /** Every order passed to `update`, in call order. */
    readonly updated: Order[] = [];

    async save(order: Order): Promise<Order> {
        this.orders.set(order.id, order);
        return order;
    }

    async update(order: Order): Promise<void> {
        this.updated.push(order);
        this.orders.set(order.id, order);
    }

    async findById(id: string): Promise<Order | null> {
        return this.orders.get(id) ?? null;
    }

    async findAll(statuses?: readonly OrderStatus[]): Promise<Order[]> {
        return [...this.orders.values()].filter(
            (order) => !statuses || statuses.includes(order.status)
        );
    }

    async findByCustomerId(
        customerId: string,
        statuses?: readonly OrderStatus[]
    ): Promise<Order[]> {
        return (await this.findAll(statuses)).filter((order) => order.isPlacedBy(customerId));
    }

    async findOrderableProducts(): Promise<OrderableProduct[]> {
        return [];
    }

    async findCustomerContact(): Promise<OrderCustomerContact | null> {
        return null;
    }

    async findAdministratorRecipients(): Promise<OrderAdministratorRecipient[]> {
        return [];
    }
}
