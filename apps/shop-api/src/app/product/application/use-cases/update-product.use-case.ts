import { ProductRepository, type ProductWithProducer } from '../../domain/product.repository';
import type { UpdateProductInput } from '../update-product.input';
import { Inject } from '@nestjs/common';

export class UpdateProductUseCase {
    constructor(@Inject(ProductRepository) private readonly repository: ProductRepository) {}

    /**
     * Applies a partial update through the Product aggregate so every change
     * goes through the domain invariants, then persists the whole aggregate.
     *
     * @throws {ProductReferenceNotFoundError} If the new producer or the new category does not exist.
     * @returns The saved product with its producer, as the read endpoints return it.
     */
    async execute(id: string, input: UpdateProductInput): Promise<ProductWithProducer> {
        const {
            name,
            price,
            vatRate,
            minStock,
            producerId,
            categoryId,
            image,
            unit,
            content,
            isAvailable
        } = input;
        const product = await this.repository.findByIdOrFail(id);

        if (name !== undefined) product.changeName(name);
        if (price !== undefined) product.changePrice(price);
        if (vatRate !== undefined) product.changeVatRate(vatRate);
        if (minStock !== undefined) product.changeMinStock(minStock);
        if (producerId !== undefined) product.changeProducer(producerId);
        if (categoryId !== undefined) product.changeCategory(categoryId);
        if (image !== undefined) product.changeImage(image);
        if (isAvailable === true) product.markAvailable();
        if (isAvailable === false) product.markUnavailable();
        if (content !== undefined) {
            // One atomic change, so a product can switch to BOUTEILLE with its content in a single PATCH.
            product.changeSaleUnit(unit ?? product.unit, content);
        } else if (unit !== undefined) {
            product.changeUnit(unit);
        }

        const saved = await this.repository.save(product);
        return this.repository.findByIdWithProducerOrFail(saved.id);
    }
}
