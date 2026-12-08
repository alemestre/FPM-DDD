import type { Primitive, PartialDeep } from 'type-fest';

/**
 * Represents a type that can either hold a value of the specified type `T` or be `null`.
 *
 * This utility type is useful when a value is optional, or its absence is explicitly
 * represented as `null`. By combining a type `T` with `null`, this type allows for more
 * expressive and type-safe code.
 *
 * @template T The type of the value that can be combined with `null`.
 */
export type MaybeNull<T> = T | null;

/**
 * Represents a value that can either be synchronously available (of type T) or a Promise that resolves to a value of type T.
 *
 * This type is useful in situations where you want to handle values that might be resolved immediately or might require asynchronous handling.
 *
 * @template T The type of the value or the resolved value of the Promise.
 */
export type MaybePromise<T> = T | Promise<T>;

/**
 * A utility type that represents a value which can either be of type `T`
 * or `undefined`. This is useful for cases where a value may or may not
 * exist or is intentionally left undefined.
 *
 * @template T - The type of the value that might be undefined.
 */
export type MaybeUndefined<T> = T | undefined;

/**
 * A utility type that represents a value which can be of type `T` or `null` or `undefined`.
 * This is useful when a value may intentionally not exist or be unassigned.
 *
 * @template T - The type of the primary value this utility type wraps.
 */
export type MaybeNullish<T> = T | null | undefined;

/**
 * Represents a generic type that can be either a single value of type `T` or an array of values of type `T`.
 *
 * This type alias is useful in situations where a parameter or return value can accept or produce
 * either a single item or multiple items.
 *
 * @template T The type of the elements or the single item.
 */
export type MaybeArray<T> = T | Array<T>;

/**
 * Represents a type that can either be a value of the specified generic type `T`
 * or a function that returns a value of type `T`.
 *
 * @template T The type of the value or the return type of the function.
 */
export type MaybeFunction<T> = T | (() => T);

/**
 * Represents a type definition for a class constructor.
 *
 * This type alias defines a structure for a constructor function that can be used
 * to create instances of a specific object type. It specifies that the constructor
 * can accept any number and type of arguments and returns an instance of the specified type.
 *
 * @template T The type of the object that the constructor creates. Defaults to `object`.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Constructor<T extends object = object> = new (...args: any[]) => T;

/**
 * Represents an abstract constructor type.
 *
 * This type definition describes a type that functions as a constructor
 * for objects of type `T`. The constructor is abstract, meaning that it
 * cannot be instantiated directly and must be extended by a concrete class.
 *
 * @template T Specifies the object type that the constructor creates.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AbstractConstructor<T extends object = object> = abstract new (...args: any[]) => T;

/**
 * A utility type that extracts the keys from a given object type `T`
 * whose values match a specified type `V`. This utility ensures that
 * only keys where the corresponding values are assignable to `V` are included.
 * The resulting keys are returned as a union of string literal types.
 *
 * @template T - The object type to evaluate.
 * @template V - The type to match against the values of `T`.
 */
export type KeysWithValueMatching<T, V> = {
    [K in keyof T]-?: T[K] extends V ? K : never;
}[keyof T] &
    string;

/**
 * A utility type that recursively makes all properties of a given type `T` required.
 * Nested objects within the type are also processed, ensuring that all their properties
 * are deeply required as well.
 *
 * This type transformation is particularly useful when you need to enforce the presence
 * of all properties in a complex, nested type structure.
 *
 * @template T The type to be transformed into a deeply required version.
 */
export type DeepRequired<T> = {
    [K in keyof T]-?: T[K] extends object ? DeepRequired<Required<T[K]>> : Required<T[K]>;
};

/**
 * A TypeScript utility type that creates a new type by marking specified fields
 * of a given type `T` as non-nullable. The specified fields `K` in the resulting
 * type cannot be null or undefined.
 *
 * @template T The original type from which the new type will be derived.
 * @template K The keys of type `T` that should be non-nullable in the resulting type.
 */
export type NonNullableFields<T, K extends keyof T> = { [P in K]: NonNullable<T[P]> };

/**
 * A utility generic type that creates a mutable version of a given type.
 * It removes the `readonly` modifier from all properties of the input type `T`,
 * making them writable.
 *
 * This is especially useful when you need to work with types that are marked
 * as `readonly` but require modifications to their properties.
 *
 * @template T - The type to be transformed into its mutable equivalent.
 */
export type Mutable<T> = { -readonly [K in keyof T]: T[K] };

export type Choosed<T> =
    | undefined
    | {
          readonly value: T;
      };

/**
 * A TypeScript type alias representing a non-nullable object type.
 *
 * This type ensures that the value assigned to it is a valid object
 * that is not null or undefined. It acts as a constraint for
 * providing a defined object structure while avoiding null values.
 *
 * Typical use cases include ensuring that an object is always
 * initialized properly and not subject to null or undefined states.
 *
 */
export type TypeDTO = NonNullable<object>;

/**
 * Represents a type for decorators in TypeScript, which can be applied to classes, methods, or properties.
 *
 * This type is a union of:
 * - `ClassDecorator`: A decorator that is applied to a class.
 * - `MethodDecorator`: A decorator that is applied to a method.
 * - `PropertyDecorator`: A decorator that is applied to a property.
 *
 * Use this type when defining a decorator that may act on any of these targets.
 */
export type Decorator = ClassDecorator | MethodDecorator | PropertyDecorator;

/**
 * Represents an array of decorators.
 *
 * A decorator is a function or construct applied to build upon or enhance
 * the behavior of a class, method, property, accessor, or parameter.
 *
 * This type encapsulates a collection of such decorators.
 */
export type Decorators = Decorator[];

/**
 * A utility type that recursively transforms all properties of a given type `T` into string type.
 *
 * The transformation rules are as follows:
 * - If the type `T` is a `Date`, it will be transformed into a `string`.
 * - If the type `T` is a `Primitive` (e.g., string, number, boolean, null, undefined, etc.), it will be transformed into a `string`.
 * - If the type `T` is an `object`, all its properties will be recursively transformed into strings using the same rules.
 * - For any other types, a `string` type will be used as a fallback.
 *
 * It is especially useful for scenarios where objects need to be serialized or their properties need
 * to be uniformly represented as strings.
 *
 * @template T - The type to transform into its "deeply stringified" equivalent.
 */
export type DeepStringify<T> = T extends Date
    ? string
    : T extends Primitive
      ? string
      : T extends object
        ? { [K in keyof T]: DeepStringify<T[K]> }
        : string;

/**
 * A type utility that creates a recursive partial version of a deeply stringified type.
 *
 * This type transforms all properties of the given type `T` into their string representations recursively,
 * and allows those properties to be optional at any depth. Arrays within the type are also traversed
 * and their elements are handled in the same recursive manner.
 *
 * @template T - The base type to be recursively stringified and made partially optional.
 */
export type PartialDeepStringify<T> = PartialDeep<DeepStringify<T>, { recurseIntoArrays: true }>;

/**
 * A generic type for representing a dictionary or map-like structure where keys are strings
 * and values are of a specified type.
 *
 * @template T - The type of the values held in the dictionary.
 */
export type Dictionary<T> = Record<string, T>;
