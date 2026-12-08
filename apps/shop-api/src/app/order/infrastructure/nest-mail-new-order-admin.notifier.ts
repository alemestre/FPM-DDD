import { NewOrderAdminNotifier } from '../application/ports/new-order-admin-notifier';
import type { OrderAdministratorRecipient } from '../domain/order.repository';
import { NewOrderAdminMail } from './mail/new-order-admin.mail';
import type { Order } from '../domain/order.entity';
import { Injectable, Logger } from '@nestjs/common';
import { EURO, PICKUP_DATE } from './mail/format';
import { MailError, Mailer } from '@nestjs/mail';
import { ConfigService } from '@nestjs/config';

/**
 * Sends the "new order" email through @nestjs/mail, which already retries transient failures:
 * one email per administrator, so no one sees the others' addresses. A failed send is logged,
 * not rethrown: the order is already saved, and the other administrators still get theirs.
 */
@Injectable()
export class NestMailNewOrderAdminNotifier implements NewOrderAdminNotifier {
    private readonly logger = new Logger(NestMailNewOrderAdminNotifier.name);

    constructor(
        private readonly mailer: Mailer,
        private readonly config: ConfigService
    ) {}

    async notify(order: Order, recipients: readonly OrderAdministratorRecipient[]): Promise<void> {
        if (recipients.length === 0) {
            return;
        }

        const { contact } = order;
        const orderNumber = order.number?.toString() ?? '';
        const url = new URL(
            `/admin/commandes/${order.id}`,
            this.config.getOrThrow<string>('FRONTEND_URL')
        );
        const data = {
            orderNumber,
            customer: { fullName: contact.fullName, email: contact.email, phone: contact.phone },
            lines: order.lines.map((line) => ({
                productName: line.productName,
                quantity: line.quantity,
                total: EURO.format(line.total)
            })),
            total: EURO.format(order.total),
            estimatedPickupDate: PICKUP_DATE.format(order.estimatedPickupDate),
            url: url.toString()
        };

        await Promise.all(
            recipients.map(async (recipient) => {
                try {
                    await this.mailer.send(NewOrderAdminMail, {
                        to: {
                            name: `${recipient.firstName} ${recipient.lastName}`,
                            address: recipient.email
                        },
                        data: { ...data, firstName: recipient.firstName }
                    });
                } catch (error) {
                    if (!(error instanceof MailError)) {
                        throw error;
                    }
                    this.logger.error(
                        `Échec de l'envoi de la nouvelle commande ${orderNumber} (${order.id}) à un administrateur`,
                        error.stack
                    );
                }
            })
        );
    }
}
