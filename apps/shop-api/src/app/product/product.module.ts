import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CreateProductUseCase } from './application/use-cases/create-product.use-case';
import { GetProductUseCase } from './application/use-cases/get-product.use-case';
import { ListProductsUseCase } from './application/use-cases/list-products.use-case';
import { RestockProductUseCase } from './application/use-cases/restock-product.use-case';
import { UpdateProductUseCase } from './application/use-cases/update-product.use-case';
import { WithdrawProductStockUseCase } from './application/use-cases/withdraw-product-stock.use-case';
import { ProductRepository } from './domain/product.repository';
import { PrismaProductRepository } from './infrastructure/prisma-product.repository';
import { AdminProductController } from './interface/http/admin-product.controller';
import { ProductController } from './interface/http/product.controller';

@Module({
    // Provides the guards behind @OnlyAdmin, which protects AdminProductController.
    imports: [AuthModule],
    controllers: [ProductController, AdminProductController],
    providers: [
        { provide: ProductRepository, useClass: PrismaProductRepository },
        CreateProductUseCase,
        ListProductsUseCase,
        GetProductUseCase,
        UpdateProductUseCase,
        RestockProductUseCase,
        WithdrawProductStockUseCase
    ],
    // Read by the cart for the stock and the products it displays.
    exports: [ProductRepository]
})
export class ProductModule {}
