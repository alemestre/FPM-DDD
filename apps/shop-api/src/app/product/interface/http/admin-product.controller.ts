import {
    Body,
    Controller,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query
} from '@nestjs/common';
import { WithdrawProductStockUseCase } from '../../application/use-cases/withdraw-product-stock.use-case';
import { toProductResponse, toProductWithProducerResponse } from './dto/product.response.mapper';
import { RestockProductUseCase } from '../../application/use-cases/restock-product.use-case';
import { CreateProductUseCase } from '../../application/use-cases/create-product.use-case';
import { UpdateProductUseCase } from '../../application/use-cases/update-product.use-case';
import { ListProductsUseCase } from '../../application/use-cases/list-products.use-case';
import { GetProductUseCase } from '../../application/use-cases/get-product.use-case';
import type { ProductResponseDto, ProductWithProducerResponseDto } from '@fpm/contracts';
import { OnlyAdmin } from '../../../auth/interface/http/only-admin.decorator';
import { ListProductsQueryDto } from './dto/list-products-query.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { StockMovementDto } from './dto/stock-movement.dto';
import { UpdateProductDto } from './dto/update-product.dto';

/**
 * Catalogue management. Creation and update return the product with its producer,
 * like the read endpoints; stock movements return the bare product.
 * No DELETE: a product is made unavailable (`isAvailable`) so that orders keep its trace.
 */
@Controller('admin/products')
@OnlyAdmin()
export class AdminProductController {
    constructor(
        private readonly createProduct: CreateProductUseCase,
        private readonly listProducts: ListProductsUseCase,
        private readonly getProduct: GetProductUseCase,
        private readonly updateProduct: UpdateProductUseCase,
        private readonly restockProduct: RestockProductUseCase,
        private readonly withdrawProductStock: WithdrawProductStockUseCase
    ) {}

    @Post()
    async create(@Body() dto: CreateProductDto): Promise<ProductWithProducerResponseDto> {
        return toProductWithProducerResponse(await this.createProduct.execute(dto));
    }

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

    @Patch(':id')
    async update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateProductDto
    ): Promise<ProductWithProducerResponseDto> {
        return toProductWithProducerResponse(await this.updateProduct.execute(id, dto));
    }

    @Post(':id/restock')
    @HttpCode(HttpStatus.OK)
    async restock(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() { quantity }: StockMovementDto
    ): Promise<ProductResponseDto> {
        return toProductResponse(await this.restockProduct.execute(id, quantity));
    }

    @Post(':id/withdraw')
    @HttpCode(HttpStatus.OK)
    async withdraw(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() { quantity }: StockMovementDto
    ): Promise<ProductResponseDto> {
        return toProductResponse(await this.withdrawProductStock.execute(id, quantity));
    }
}
