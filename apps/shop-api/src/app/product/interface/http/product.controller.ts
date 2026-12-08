import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ListProductsUseCase } from '../../application/use-cases/list-products.use-case';
import { GetProductUseCase } from '../../application/use-cases/get-product.use-case';
import { toProductWithProducerResponse } from './dto/product.response.mapper';
import type { ProductWithProducerResponseDto } from '@fpm/contracts';
import { ListProductsQueryDto } from './dto/list-products-query.dto';

/**
 * Public catalogue: the reads the shop needs. Writes are in AdminProductController.
 */
@Controller('products')
export class ProductController {
    constructor(
        private readonly listProducts: ListProductsUseCase,
        private readonly getProduct: GetProductUseCase
    ) {}

    @Get()
    async findAll(
        @Query() filters: ListProductsQueryDto
    ): Promise<ProductWithProducerResponseDto[]> {
        const products = await this.listProducts.execute(filters);
        return products.map(toProductWithProducerResponse);
    }

    @Get(':id')
    async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<ProductWithProducerResponseDto> {
        return toProductWithProducerResponse(await this.getProduct.execute(id));
    }
}
