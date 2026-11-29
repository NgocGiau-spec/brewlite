import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { CategoriesModule } from './categories/categories.module';
import { ToppingsModule } from './toppings/toppings.module';

@Module({
  imports: [
    PrismaModule,
    CategoriesModule,
    ProductsModule,
    ToppingsModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
