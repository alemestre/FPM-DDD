import type { OrderResponseDto as Order } from '@fpm/contracts';
import type { EntitySpecs } from '../../../shared/CRUD/crud';
import { SHOP_TIME_ZONE } from '@fpm/tools';

/** Rubrique commandes, en lecture seule : un client passe sa commande, l'admin suit son cycle de vie. */
export const ORDER_SPECS: EntitySpecs<Order> = {
    name: 'commande',
    key: 'number',
    gender: 'F',
    basePath: 'commandes'
};

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('fr-FR', {
    timeZone: SHOP_TIME_ZONE,
    dateStyle: 'short',
    timeStyle: 'short'
});
const DAY_FORMAT = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', dateStyle: 'short' });

/** « 16/11/2026 12:00 », à l'heure de la boutique. */
export const formatDateTime = (isoDateTime: string) =>
    DATE_TIME_FORMAT.format(new Date(isoDateTime));

/** « 18/11/2026 » : `YYYY-MM-DD` est un jour du calendrier, sans fuseau. */
export const formatDay = (isoDay: string) => DAY_FORMAT.format(new Date(isoDay));
