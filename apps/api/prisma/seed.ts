import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('=== NẠP DỮ LIỆU THỰC ĐƠN MẪU CHO SPRINT 1 MVP ===');

  const catCoffee = await prisma.category.upsert({
    where: { name: 'Cà phê' },
    update: { isActive: true },
    create: { name: 'Cà phê', isActive: true },
  });

  const catTea = await prisma.category.upsert({
    where: { name: 'Trà trái cây' },
    update: { isActive: true },
    create: { name: 'Trà trái cây', isActive: true },
  });

  const catMilkTea = await prisma.category.upsert({
    where: { name: 'Trà sữa' },
    update: { isActive: true },
    create: { name: 'Trà sữa', isActive: true },
  });

  const catFreeze = await prisma.category.upsert({
    where: { name: 'Đá xay & Matcha' },
    update: { isActive: true },
    create: { name: 'Đá xay & Matcha', isActive: true },
  });

  const toppingsData = [
    { name: 'Trân châu đen', price: 5000 },
    { name: 'Trân châu trắng', price: 6000 },
    { name: 'Thạch nha đam', price: 7000 },
    { name: 'Kem cheese Macchiato', price: 10000 },
    { name: 'Pudding trứng', price: 8000 },
  ];

  for (const t of toppingsData) {
    await prisma.topping.upsert({
      where: { name: t.name },
      update: { price: t.price, isAvailable: true },
      create: { ...t, isAvailable: true },
    });
  }

  const productsData = [
    {
      name: 'Cà phê sữa đá BrewLite',
      description:
        'Hạt cà phê Robusta phối Arabica đậm đà vị truyền thống hòa quyện cùng sữa đặc béo ngậy.',
      basePrice: 29000,
      imageUrl: '/images/products/ca-phe-sua-da.jpg',
      categoryId: catCoffee.id,
      stockQuantity: 150,
      sizes: [
        { name: 'Size S', extraPrice: 0, onHand: 100 },
        { name: 'Size M', extraPrice: 6000, onHand: 100 },
        { name: 'Size L', extraPrice: 10000, onHand: 80 },
      ],
    },
    {
      name: 'Latte Hạnh Nhân',
      description:
        'Espresso thơm dịu cùng sữa tươi thanh trùng và lớp bọt sữa mịn màng kèm sốt hạnh nhân.',
      basePrice: 39000,
      imageUrl: '/images/products/latte-hanh-nhan.jpg',
      categoryId: catCoffee.id,
      stockQuantity: 80,
      sizes: [
        { name: 'Size M', extraPrice: 0, onHand: 80 },
        { name: 'Size L', extraPrice: 8000, onHand: 60 },
      ],
    },
    {
      name: 'Trà Đào Cam Sả',
      description:
        'Vị trà thơm nồng kết hợp hương cam tươi chua ngọt, miếng đào giòn rụm và sả thơm thư giãn.',
      basePrice: 35000,
      imageUrl: '/images/products/tra-dao-cam-xa.jpg',
      categoryId: catTea.id,
      stockQuantity: 120,
      sizes: [
        { name: 'Size M', extraPrice: 0, onHand: 120 },
        { name: 'Size L', extraPrice: 6000, onHand: 90 },
      ],
    },
    {
      name: 'Trà Sữa Ô Long Nướng',
      description:
        'Trà Ô long được sao nướng đậm hương thơm khói kết hợp sữa béo ngậy chuẩn vị Đài Loan.',
      basePrice: 38000,
      imageUrl: '/images/products/tra-sua-olong-nuong.jpg',
      categoryId: catMilkTea.id,
      stockQuantity: 200,
      sizes: [
        { name: 'Size M', extraPrice: 0, onHand: 150 },
        { name: 'Size L', extraPrice: 7000, onHand: 100 },
      ],
    },
    {
      name: 'Matcha Đá Xay Kem Tuyết',
      description:
        'Matcha Uji Nhật Bản nguyên chất xay mịn cùng sữa béo và lớp bông kem ngọt ngào.',
      basePrice: 45000,
      imageUrl: '/images/products/matcha-da-xoay-kem-tuyet.jpg',
      categoryId: catFreeze.id,
      stockQuantity: 60,
      sizes: [
        { name: 'Size M', extraPrice: 0, onHand: 60 },
        { name: 'Size L', extraPrice: 8000, onHand: 40 },
      ],
    },
    {
      name: 'Trà Vải Hoa Hồng',
      description:
        'Nước cốt trà đen thanh mát kết hợp quả vải ngâm ngọt mọng và hương hoa hồng quyến rũ.',
      basePrice: 36000,
      imageUrl: '/images/products/tra-vai-hoa-hong.jpg',
      categoryId: catTea.id,
      stockQuantity: 90,
      sizes: [
        { name: 'Size M', extraPrice: 0, onHand: 90 },
        { name: 'Size L', extraPrice: 6000, onHand: 60 },
      ],
    },
  ];

  for (const p of productsData) {
    const existing = await prisma.product.findFirst({
      where: { name: p.name },
    });

    if (!existing) {
      await prisma.product.create({
        data: {
          name: p.name,
          description: p.description,
          basePrice: p.basePrice,
          imageUrl: p.imageUrl,
          categoryId: p.categoryId,
          stockQuantity: p.stockQuantity,
          sizes: {
            create: p.sizes,
          },
        },
      });
    } else {
      await prisma.size.updateMany({
        where: { productId: existing.id, onHand: null },
        data: { onHand: 100 },
      });
    }
  }

  console.log('=== ĐÃ NẠP HOÀN TẤT DANH MỤC, SẢN PHẨM, SIZE VÀ TOPPING! ===');
}

main()
  .catch((e) => {
    console.error('Lỗi khi nạp seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
