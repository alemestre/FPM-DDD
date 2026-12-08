import type { CrudLoadComponent } from '../admin.routes';

// Imports dynamiques à chemin littéral : chaque page dans son propre chunk (voir categories.component.ts).
export const administratorsComponent: CrudLoadComponent = {
    list: () => import('./list/administrator-list').then((m) => m.AdministratorList),
    create: () => import('./form/administrator-form').then((m) => m.AdministratorForm),
    read: () => import('./detail/administrator-detail').then((m) => m.AdministratorDetail),
    update: () => import('./form/administrator-form').then((m) => m.AdministratorForm)
};
