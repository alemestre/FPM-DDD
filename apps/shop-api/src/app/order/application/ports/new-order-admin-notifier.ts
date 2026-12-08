import type { OrderAdministratorRecipient } from '../../domain/order.repository';
import type { Order } from '../../domain/order.entity';

/** Tells the administrators that a customer or a guest has placed a new order. */
export abstract class NewOrderAdminNotifier {
    abstract notify(
        order: Order,
        recipients: readonly OrderAdministratorRecipient[]
    ): Promise<void>;
}
