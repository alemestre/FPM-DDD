import {
    CHECKOUT_IDENTIFICATION_URL,
    checkoutMatch,
    identificationGuard
} from './guards/checkout-access.guard';
import { adminRoutes } from './pages/admin/admin.routes';
import { MainLayout } from './layout/main/main-layout';
import { authRoutes } from './pages/auth/auth.routes';
import { Category } from './pages/category/category';
import { Profile } from './pages/profile/profile';
import { authGuard } from './guards/auth.guard';
import { About } from './pages/about/about';
import { Home } from './pages/home/home';
import { Route } from '@angular/router';

export const appRoutes: Route[] = [
    ...adminRoutes,
    {
        path: '',
        component: MainLayout,
        children: [
            {
                path: '',
                children: [
                    {
                        path: '',
                        redirectTo: '/home',
                        pathMatch: 'full'
                    },
                    {
                        path: 'home',
                        component: Home,
                        data: { breadcrumb: 'Accueil' }
                    },
                    {
                        path: 'a-propos',
                        component: About,
                        data: { breadcrumb: 'À propos' }
                    },
                    {
                        path: 'produits/:slug',
                        component: Category,
                        data: { breadcrumb: 'Produits' }
                    },
                    {
                        path: 'panier',
                        loadComponent: () =>
                            import('./pages/cart/cart').then((m) => m.CartComponent)
                    },
                    {
                        path: 'checkout',
                        canMatch: [checkoutMatch],
                        loadComponent: () =>
                            import('./pages/checkout/summary/checkout-summary').then(
                                (m) => m.CheckoutSummary
                            ),
                        data: { breadcrumb: 'Commande' }
                    },
                    {
                        // Ni connecté ni invité : choisir d'abord.
                        path: 'checkout',
                        pathMatch: 'full',
                        redirectTo: CHECKOUT_IDENTIFICATION_URL
                    },
                    {
                        path: 'checkout/identification',
                        canActivate: [identificationGuard],
                        loadComponent: () =>
                            import('./pages/checkout/identification/identification').then(
                                (m) => m.Identification
                            ),
                        data: { breadcrumb: 'Identification' }
                    },
                    {
                        path: 'checkout/confirmation',
                        loadComponent: () =>
                            import('./pages/checkout/confirmation/confirmation').then(
                                (m) => m.Confirmation
                            ),
                        data: { breadcrumb: 'Confirmation' }
                    },
                    {
                        path: 'profil',
                        component: Profile,
                        canActivate: [authGuard],
                        data: { breadcrumb: 'Profil' }
                    },
                    {
                        path: 'profil/commandes/:id',
                        canActivate: [authGuard],
                        loadComponent: () =>
                            import('./pages/profile/orders/order-detail/order-detail').then(
                                (m) => m.OrderDetail
                            ),
                        data: { breadcrumb: 'Détail de la commande' }
                    }
                ]
            }
        ]
    },
    { ...authRoutes },
    {
        path: '**',
        redirectTo: '/home'
    }
];
