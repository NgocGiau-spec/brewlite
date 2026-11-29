import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import type { EmailService } from './email.service';
import type { PrismaService } from '../prisma/prisma.service';

function p2002Error() {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: '6.4.1',
  });
}

describe('AuthService.register unverified account re-registration', () => {
  const validDto = {
    email: 'guest@brewlite.test',
    fullName: 'Nguyen Van Moi',
    password: 'A strong new password 2026',
  };

  function createHarness(overrides?: {
    existingUser?: Record<string, unknown> | null;
    recentOtpCount?: number;
    updateCount?: number;
  }) {
    const sentEmails: Array<{ email: string; code: string }> = [];
    const tx = {
      user: {
        findUnique: jest.fn().mockResolvedValue(overrides?.existingUser ?? null),
        updateMany: jest
          .fn()
          .mockResolvedValue({ count: overrides?.updateCount ?? 1 }),
      },
      emailVerification: {
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      idempotencyRecord: {
        count: jest.fn().mockResolvedValue(overrides?.recentOtpCount ?? 0),
        create: jest.fn().mockResolvedValue({ id: 'idem-1' }),
      },
    };
    const prisma = {
      user: {
        create: jest.fn().mockRejectedValue(p2002Error()),
        findUnique: jest.fn().mockResolvedValue({
          id: 'user-1',
          email: validDto.email,
          emailVerifiedAt: null,
          isActive: true,
          emailVerification: null,
        }),
      },
      emailVerification: {
        create: jest.fn().mockResolvedValue({ id: 'ev-new' }),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: jest.fn((fn: (client: typeof tx) => Promise<unknown>) =>
        fn(tx),
      ),
    };
    const email = {
      sendVerification: jest.fn(async (address: string, code: string) => {
        sentEmails.push({ email: address, code });
      }),
    };
    const service = new AuthService(
      prisma as unknown as PrismaService,
      email as unknown as EmailService,
    );
    return { service, prisma, tx, email, sentEmails };
  }

  it('overwrites an unverified CUSTOMER after 60s cooldown, invalidates old OTP, and sends a fresh OTP', async () => {
    const { service, tx, sentEmails } = createHarness({
      existingUser: {
        id: 'user-1',
        email: validDto.email,
        emailVerifiedAt: null,
        isActive: true,
        role: UserRole.CUSTOMER,
        emailVerification: {
          sentAt: new Date(Date.now() - 120_000),
        },
      },
      recentOtpCount: 1,
    });

    const result = await service.register(validDto);

    expect(result.message).toContain('Đã gửi mã OTP');
    expect(tx.user.updateMany).toHaveBeenCalledTimes(1);
    const updateArg = tx.user.updateMany.mock.calls[0][0] as {
      where: Record<string, unknown>;
      data: { fullName: string; passwordHash: string };
    };
    expect(updateArg.where).toEqual({
      id: 'user-1',
      emailVerifiedAt: null,
      isActive: true,
      role: UserRole.CUSTOMER,
    });
    expect(updateArg.data.fullName).toBe(validDto.fullName);
    expect(
      await bcrypt.compare(validDto.password, updateArg.data.passwordHash),
    ).toBe(true);
    expect(tx.emailVerification.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
    });
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0].email).toBe(validDto.email);
    expect(sentEmails[0].code).toMatch(/^\d{6}$/);
  });

  it('rejects re-registration for an already verified account without modifying it', async () => {
    const { service, tx, sentEmails } = createHarness({
      existingUser: {
        id: 'user-1',
        email: validDto.email,
        emailVerifiedAt: new Date('2026-11-01T00:00:00Z'),
        isActive: true,
        role: UserRole.CUSTOMER,
        emailVerification: null,
      },
    });

    await expect(service.register(validDto)).rejects.toThrow(ConflictException);
    expect(tx.user.updateMany).not.toHaveBeenCalled();
    expect(tx.emailVerification.deleteMany).not.toHaveBeenCalled();
    expect(sentEmails).toHaveLength(0);
  });

  it('rejects re-registration for disabled or non-CUSTOMER accounts', async () => {
    for (const overrides of [
      { isActive: false, role: UserRole.CUSTOMER },
      { isActive: true, role: UserRole.STAFF },
      { isActive: true, role: UserRole.ADMIN },
    ]) {
      const { service, tx, sentEmails } = createHarness({
        existingUser: {
          id: 'user-1',
          email: validDto.email,
          emailVerifiedAt: null,
          emailVerification: null,
          ...overrides,
        },
      });
      await expect(service.register(validDto)).rejects.toThrow(
        ConflictException,
      );
      expect(tx.user.updateMany).not.toHaveBeenCalled();
      expect(sentEmails).toHaveLength(0);
    }
  });

  it('blocks overwrite during the 60s OTP cooldown so an active OTP cannot verify a newly overwritten password', async () => {
    const { service, tx, sentEmails } = createHarness({
      existingUser: {
        id: 'user-1',
        email: validDto.email,
        emailVerifiedAt: null,
        isActive: true,
        role: UserRole.CUSTOMER,
        emailVerification: {
          sentAt: new Date(Date.now() - 10_000),
        },
      },
    });

    await expect(service.register(validDto)).rejects.toThrow(ConflictException);
    expect(tx.user.updateMany).not.toHaveBeenCalled();
    expect(tx.emailVerification.deleteMany).not.toHaveBeenCalled();
    expect(sentEmails).toHaveLength(0);
  });

  it('blocks overwrite when the 3-per-15-minute OTP quota is exhausted', async () => {
    const { service, tx, sentEmails } = createHarness({
      existingUser: {
        id: 'user-1',
        email: validDto.email,
        emailVerifiedAt: null,
        isActive: true,
        role: UserRole.CUSTOMER,
        emailVerification: {
          sentAt: new Date(Date.now() - 120_000),
        },
      },
      recentOtpCount: 3,
    });

    await expect(service.register(validDto)).rejects.toThrow(
      BadRequestException,
    );
    expect(tx.user.updateMany).not.toHaveBeenCalled();
    expect(tx.emailVerification.deleteMany).not.toHaveBeenCalled();
    expect(sentEmails).toHaveLength(0);
  });
});
