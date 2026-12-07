import type { AdministratorResponseDto as Administrator } from '@fpm/contracts';
import type { EntitySpecs } from '../../../shared/CRUD/crud';

/** Rubrique administrateurs, partagée par la liste, la fiche et le formulaire. */
export const ADMINISTRATOR_SPECS: EntitySpecs<Administrator> = {
  name: 'administrateur',
  key: ['firstName', 'lastName'],
  gender: 'M',
  basePath: 'administrateurs'
};
