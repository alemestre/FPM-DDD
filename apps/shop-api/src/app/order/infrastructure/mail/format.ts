/** Formats shared by the order emails. */
export const EURO = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

/** The pickup date is a calendar day stored at 00:00 UTC: it is printed in UTC to keep that day. */
export const PICKUP_DATE = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
});
