import { NestMailNewOrderAdminNotifier } from './nest-mail-new-order-admin.notifier';
import { PostalAddress } from '../../shared/domain/value-objects/postal-address.value-object';
import { OrderContact } from '../domain/order-contact.value-object';
import { OrderNumber } from '../domain/order-number.value-object';
import { NewOrderAdminMail } from './mail/new-order-admin.mail';
import { OrderLine } from '../domain/order-line.value-object';
import { MailError, type Mailer } from '@nestjs/mail';
import type { ConfigService } from '@nestjs/config';
import { Order } from '../domain/order.entity';
import { Logger } from '@nestjs/common';

jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));
jest.mock('uuid', () => ({
    v4: jest.fn(() => '12345678-1234-4123-8123-123456789abc'),
    validate: jest.fn(() => true)
}));

/** Intl inserts narrow no-break spaces in French amounts. */
const normalizeSpaces = (value: unknown) =>
    JSON.parse(JSON.stringify(value).replace(/[\u202f\u00a0]/g, ' '));

const ALICE = { firstName: 'Alice', lastName: 'Martin', email: 'alice@example.fr' };
const BRUNO = { firstName: 'Bruno', lastName: 'Le Gall', email: 'bruno@example.fr' };

describe('NestMailNewOrderAdminNotifier', () => {
    let mailer: { send: jest.Mock };
    let notifier: NestMailNewOrderAdminNotifier;
    let order: Order;

    beforeEach(() => {
        mailer = { send: jest.fn().mockResolvedValue({}) };
        const config = { getOrThrow: jest.fn(() => 'https://boutique.example.fr') };
        notifier = new NestMailNewOrderAdminNotifier(
            mailer as unknown as Mailer,
            config as unknown as ConfigService
        );
        order = Order.place({
            customerId: null,
            contact: OrderContact.create({
                firstName: 'Paul',
                lastName: 'Durand',
                email: 'paul@example.fr',
                phone: '0698765432'
            }),
            billingAddress: PostalAddress.create({
                line1: '2 quai Est',
                postalCode: '29200',
                city: 'Brest'
            }),
            lines: [
                OrderLine.create({
                    productId: 'a3bb189e-8bf9-4888-9912-ace4e6543002',
                    productName: 'Farine',
                    unitPrice: 2.5,
                    vatRate: 20,
                    quantity: 2
                })
            ],
            orderedAt: new Date('2026-11-16T11:00:00Z')
        });
        order.assignNumber(OrderNumber.of('2026-11', 4));
    });

    afterEach(() => jest.restoreAllMocks());

    it('envoie à chaque administrateur son propre e-mail, avec le résumé et le lien vers la fiche', async () => {
        await notifier.notify(order, [ALICE, BRUNO]);

        expect(mailer.send).toHaveBeenCalledTimes(2);
        const [mailable, message] = mailer.send.mock.calls[0];
        expect(mailable).toBe(NewOrderAdminMail);
        expect(normalizeSpaces(message)).toEqual({
            to: { name: 'Alice Martin', address: 'alice@example.fr' },
            data: {
                firstName: 'Alice',
                orderNumber: '2026-11-4',
                customer: {
                    fullName: 'Paul Durand',
                    email: 'paul@example.fr',
                    phone: '+33698765432'
                },
                lines: [{ productName: 'Farine', quantity: 2, total: '6,00 €' }],
                total: '6,00 €',
                estimatedPickupDate: 'jeudi 19 novembre 2026',
                url: `https://boutique.example.fr/admin/commandes/${order.id}`
            }
        });
        expect(mailer.send.mock.calls[1][1]).toMatchObject({
            to: { name: 'Bruno Le Gall', address: 'bruno@example.fr' },
            data: { firstName: 'Bruno' }
        });
    });

    it("n'envoie rien sans administrateur à prévenir", async () => {
        await notifier.notify(order, []);

        expect(mailer.send).not.toHaveBeenCalled();
    });

    it("journalise un échec d'envoi sans le propager, et prévient quand même les autres", async () => {
        const logError = jest.spyOn(Logger.prototype, 'error').mockImplementation();
        mailer.send
            .mockRejectedValueOnce(new MailError('SMTP indisponible', { permanent: false }))
            .mockResolvedValueOnce({});

        await expect(notifier.notify(order, [ALICE, BRUNO])).resolves.toBeUndefined();
        expect(mailer.send).toHaveBeenCalledTimes(2);
        expect(logError).toHaveBeenCalledTimes(1);
        expect(logError).toHaveBeenCalledWith(
            expect.stringContaining('2026-11-4'),
            expect.any(String)
        );
    });

    it('propage les erreurs qui ne viennent pas du mailer', async () => {
        const bug = new TypeError('bug');
        mailer.send.mockRejectedValue(bug);

        await expect(notifier.notify(order, [ALICE])).rejects.toBe(bug);
    });
});
