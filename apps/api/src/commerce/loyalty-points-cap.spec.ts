import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CommerceService } from './commerce.service';

describe('CommerceService unlimited valid coupon, loyalty clamping, and 10,000 VND minimum payable', () => {
  function setup(
    loyaltyPoints: number,
    promoOverride: Partial<{
      discountType: 'FIXED_AMOUNT' | 'PERCENTAGE';
      discountValue: Prisma.Decimal;
      maxDiscount: Prisma.Decimal | null;
    }> = {},
  ) {
    const D = Prisma.Decimal;
    const product = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Cà phê sữa đá',
      basePrice: new D(100000),
      isAvailable: true,
      category: { isActive: true },
    };
    const size = {
      id: '22222222-2222-4222-8222-222222222222',
      productId: product.id,
      name: 'M',
      extraPrice: new D(0),
      isAvailable: true,
      onHand: 10,
      reserved: 0,
    };
    const promotion = {
      id: 'promo-1',
      code: 'SAVE10',
      discountType: 'FIXED_AMOUNT',
      discountValue: new D(10000),
      maxDiscount: null,
      minOrderValue: null,
      usageLimit: 10,
      usedCount: 0,
      reservedCount: 0,
      isActive: true,
      startDate: new Date(Date.now() - 60000),
      endDate: new Date(Date.now() + 60000),
      ...promoOverride,
    };
    const inventory = {
      validateSellableConfiguration: jest.fn().mockResolvedValue({
        product,
        size: { ...size, availableQuantity: 10 },
        toppings: [],
      }),
    };
    const db = {
      promotion: { findUnique: jest.fn().mockResolvedValue(promotion) },
      user: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          id: 'user-1',
          loyaltyPoints,
          reservedPoints: 0,
        }),
      },
    } as unknown as PrismaService;
    const service = new CommerceService(db, inventory as never, {} as never);
    return { service, product, size };
  }

  it('applies valid coupons above 50% without hard cap while preserving 10,000 VND minimum payable', async () => {
    const D = Prisma.Decimal;
    const { service, product, size } = setup(0, {
      discountType: 'PERCENTAGE',
      discountValue: new D(75),
    });
    const item = {
      productId: product.id,
      sizeId: size.id,
      quantity: 1,
      toppingIds: [],
      note: '',
    };

    const res = await service.quote('user-1', {
      items: [item],
      couponCode: 'SAVE10',
      pointsUsed: 0,
    });
    expect(res.discountAmount).toBe('75000');
    expect(res.finalTotal).toBe('25000');
  });

  it('clamps pointsUsed to maxRedeemablePoints so finalTotal stays >= 10,000 VND and rejects above wallet balance', async () => {
    const { service, product, size } = setup(950);
    const item = {
      productId: product.id,
      sizeId: size.id,
      quantity: 1,
      toppingIds: [],
      note: '',
    };

    // subtotal = 100,000; coupon = 10,000 => after = 90,000 => max redeemable = (90,000 - 10,000) / 100 = 800 points
    const clamped = await service.quote('user-1', {
      items: [item],
      couponCode: 'SAVE10',
      pointsUsed: 900,
    });
    expect(clamped.maxRedeemablePoints).toBe(800);
    expect(clamped.pointsUsed).toBe(800);
    expect(clamped.pointsReturned).toBe(100);
    expect(clamped.pointsDiscount).toBe('80000');
    expect(clamped.finalTotal).toBe('10000');

    const exact = await service.quote('user-1', {
      items: [item],
      couponCode: 'SAVE10',
      pointsUsed: 800,
    });
    expect(exact.quoteFingerprint).toBe(clamped.quoteFingerprint);

    await expect(
      service.quote('user-1', {
        items: [item],
        couponCode: 'SAVE10',
        pointsUsed: 951,
      }),
    ).rejects.toMatchObject({
      status: 422,
      response: {
        code: 'POINTS_EXCEED_BALANCE',
      },
    });
  });
});
