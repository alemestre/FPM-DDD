import { ProductRepository, type ProductWithProducer } from '../../domain/product.repository';
import type { CreateProductInput } from '../create-product.input';
import { Product } from '../../domain/product.entity';
import { Inject } from '@nestjs/common';

export class CreateProductUseCase {
    constructor(@Inject(ProductRepository) private readonly repository: ProductRepository) {}

    /**
     * @throws {DomainValidationError} If a product invariant is broken.
     * @throws {ProductReferenceNotFoundError} If the producer or the category does not exist.
     * @returns The saved product with its producer, as the read endpoints return it.
     */
    async execute(input: CreateProductInput): Promise<ProductWithProducer> {
        const {
            name,
            price,
            vatRate,
            stock,
            minStock,
            producerId,
            categoryId,
            image,
            unit,
            content,
            isAvailable
        } = input;
        const product = Product.create(
            name,
            price,
            vatRate,
            stock,
            minStock,
            producerId,
            categoryId,
            image,
            unit,
            content ?? null,
            isAvailable ?? true
        );

        const saved = await this.repository.save(product);
        return this.repository.findByIdWithProducerOrFail(saved.id);
    }
}
