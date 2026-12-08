import { MaybeArray, MaybeFunction, MaybeUndefined } from '@fpm/types';
import type { JsonObject } from 'type-fest';
import type { Signal } from '@angular/core';

export type Query = MaybeFunction<JsonObject>;

export type ResourceQuery = Signal<MaybeUndefined<JsonObject>>;

export type Nodes = MaybeFunction<MaybeArray<string>>;

/**
 * Nodes d'une ressource, relatifs à la rubrique : une valeur fixe, ou une fonction (un signal convient)
 * relue à chaque changement des signaux qu'elle lit. Si elle renvoie `undefined`, aucune requête.
 */
export type ResourceNodes = MaybeArray<string> | (() => MaybeUndefined<MaybeArray<string>>);
