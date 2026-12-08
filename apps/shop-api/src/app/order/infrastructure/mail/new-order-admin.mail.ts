import type { Mailable, MailTemplateContent } from '@nestjs/mail';
import { Injectable } from '@nestjs/common';

export interface NewOrderAdminMailLine {
    readonly productName: string;
    readonly quantity: number;
    /** Line total including VAT, already formatted ("12,50 €"). */
    readonly total: string;
}

export interface NewOrderAdminMailData {
    /** First name of the administrator the email is sent to. */
    readonly firstName: string;
    readonly orderNumber: string;
    readonly customer: {
        readonly fullName: string;
        readonly email: string;
        readonly phone: string;
    };
    readonly lines: readonly NewOrderAdminMailLine[];
    /** Total including VAT, already formatted. */
    readonly total: string;
    /** Indicative pickup date, already formatted ("jeudi 26 novembre 2026"). */
    readonly estimatedPickupDate: string;
    /** Order page in the admin area. */
    readonly url: string;
}

/**
 * Email sent to each administrator when a new order is placed. Rendered from
 * `assets/mail/templates/new-order-admin.html` (and `.txt`), which escape every value.
 */
@Injectable()
export class NewOrderAdminMail implements Mailable<NewOrderAdminMailData> {
    render(data: NewOrderAdminMailData): MailTemplateContent {
        return {
            subject: `Nouvelle commande n° ${data.orderNumber} — ${data.customer.fullName}`,
            template: 'new-order-admin',
            context: { ...data }
        };
    }
}
