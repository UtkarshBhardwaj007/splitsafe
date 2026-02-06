import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getWalletByUserId, getBalance } from '@/services/blockchain/wallet';

export async function GET() {
  try {
    const payload = await getCurrentUser();

    if (!payload) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const wallet = await getWalletByUserId(payload.userId);

    if (!wallet) {
      return NextResponse.json(
        { success: false, error: 'Wallet not found' },
        { status: 404 }
      );
    }

    const balance = await getBalance(wallet.address);

    return NextResponse.json({
      success: true,
      balance: {
        free: balance.free.toString(),
        reserved: balance.reserved.toString(),
        total: balance.total.toString(),
        formatted: balance.formatted,
      },
    });
  } catch (error) {
    console.error('Get balance error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch balance from blockchain' },
      { status: 500 }
    );
  }
}
