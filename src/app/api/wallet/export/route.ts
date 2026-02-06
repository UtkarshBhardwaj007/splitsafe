import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { getWalletByUserId, exportMnemonic } from '@/services/blockchain/wallet';
import { prisma } from '@/lib/db';
import { verifyPassword } from '@/lib/crypto';

const exportSchema = z.object({
  password: z.string().min(1, 'Password is required'),
});

export async function POST(request: NextRequest) {
  try {
    const payload = await getCurrentUser();

    if (!payload) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Validate input
    const validationResult = exportSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: validationResult.error.errors[0].message,
        },
        { status: 400 }
      );
    }

    const { password } = validationResult.data;

    // Verify user password first
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    const isValidPassword = await verifyPassword(user.passwordHash, password);

    if (!isValidPassword) {
      return NextResponse.json(
        { success: false, error: 'Invalid password' },
        { status: 401 }
      );
    }

    // Get wallet data
    const wallet = await getWalletByUserId(payload.userId);

    if (!wallet) {
      return NextResponse.json(
        { success: false, error: 'Wallet not found' },
        { status: 404 }
      );
    }

    // Export mnemonic
    try {
      const mnemonic = await exportMnemonic(wallet, password);

      return NextResponse.json({
        success: true,
        mnemonic,
      });
    } catch {
      return NextResponse.json(
        { success: false, error: 'Failed to decrypt wallet. Invalid password.' },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error('Export wallet error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
