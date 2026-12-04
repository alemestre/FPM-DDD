import type { CrudLoadComponent } from '../admin.routes';

export const productsComponent: CrudLoadComponent = {
    list: () => import('./list/admin-product-list').then((m) => m.AdminProductList),
    create: () => import('./form/admin-product-form').then((m) => m.AdminProductForm),
    read: () => import('./detail/admin-product-detail').then((m) => m.AdminProductDetail),
    update: () => import('./form/admin-product-form').then((m) => m.AdminProductForm),
};
