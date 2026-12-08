import { Route } from '@angular/router';

export const customersRoute: Route = {
    path: 'clients',
    children: [
        {
            path: '',
            loadComponent: () =>
                import('./list/admin-customer-list').then((m) => m.AdminCustomerList),
            data: { breadcrumb: 'Client' }
        },
        {
            path: ':id',
            loadComponent: () =>
                import('./detail/admin-customer-detail').then((m) => m.AdminCustomerDetail),
            data: { breadcrumb: 'Fiche client' }
        }
    ]
};
