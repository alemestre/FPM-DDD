import { ProductReferenceNotFoundError } from '../domain/errors/product-reference-not-found.error';
import {
    ProductRepository,
    type ProductFilters,
    type ProductWithProducer
} from '../domain/product.repository';
import type { Product } from '../domain/product.entity';
import { NotFoundException } from '@nestjs/common';

export const PRODUCER_ID = 'a3bb189e-8bf9-4888-9912-ace4e6543002';
export const MISSING_PRODUCER_ID = 'f3bb189e-8bf9-4888-9912-ace4e6543002';
export const PRODUCER = { id: PRODUCER_ID, name: 'Ferme des Lilas' };

/**
 * In-memory ProductRepository honouring the port contract, including
 * ProductReferenceNotFoundError for unknown producers.
 */
export class InMemoryProductRepository extends ProductRepository {
    readonly products = new Map<string, Product>();

    async save(product: Product): Promise<Product> {
        if (product.producerId === MISSING_PRODUCER_ID) throw new ProductReferenceNotFoundError();
        this.products.set(product.id, product);
        return product;
    }

    async findById(id: string): Promise<Product | null> {
        return this.products.get(id) ?? null;
    }

    async findByIdOrFail(id: string): Promise<Product> {
        const product = this.products.get(id);
        if (!product) throw new NotFoundException();
        return product;
    }

    async findAll(): Promise<Product[]> {
        return [...this.products.values()];
    }

    async findManyWithProducer({
        categoryId,
        isAvailable,
        productIds
    }: ProductFilters = {}): Promise<ProductWithProducer[]> {
        return [...this.products.values()]
            .filter((product) => productIds === undefined || productIds.includes(product.id))
            .filter((product) => categoryId === undefined || product.categoryId === categoryId)
            .filter((product) => isAvailable === undefined || product.isAvailable === isAvailable)
            .map((product) => this.withProducer(product));
    }

    async findByIdWithProducerOrFail(id: string): Promise<ProductWithProducer> {
        return this.withProducer(await this.findByIdOrFail(id));
    }

    private withProducer(product: Product): ProductWithProducer {
        if (product.producerId !== PRODUCER.id)
            throw new Error(`unknown producer ${product.producerId}`);
        return { product, producer: PRODUCER };
    }

    async update(): Promise<Product> {
        throw new Error('not used by the product use cases');
    }

    async delete(id: string): Promise<void> {
        this.products.delete(id);
    }
}
