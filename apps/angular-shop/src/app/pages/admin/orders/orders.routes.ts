import { Route } from '@angular/router';

/** Pas d'ajout ni de modification : la liste et la fiche. */
export const ordersRoute: Route = {
    path: 'commandes',
    children: [
        {
            path: '',
            loadComponent: () => import('./list/admin-order-list').then((m) => m.AdminOrderList),
            data: { breadcrumb: 'Commandes' }
        },
        {
            path: ':id',
            loadComponent: () =>
                import('./detail/admin-order-detail').then((m) => m.AdminOrderDetail),
            data: { breadcrumb: 'Commandes — Fiche' }
        }
    ]
};
