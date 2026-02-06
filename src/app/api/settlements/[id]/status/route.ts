import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { checkSettlementStatus, getSettlementById } from '@/services/settlement.service';

// GET /api/settlements/[id]/status - Check settlement status
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = await getCurrentUser();

    if (!payload) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Get settlement to verify access
    const settlement = await getSettlementById(id);

    if (!settlement) {
      return NextResponse.json(
        { success: false, error: 'Settlement not found' },
        { status: 404 }
      );
    }

    // Check if user is involved in the settlement
    if (
      settlement.fromUserId !== payload.userId &&
      settlement.toUserId !== payload.userId
    ) {
      return NextResponse.json(
        { success: false, error: 'Not authorized to view this settlement' },
        { status: 403 }
      );
    }

    // Check status
    const status = await checkSettlementStatus(id);

    return NextResponse.json({
      success: true,
      settlement: {
        id: settlement.id,
        fromUser: settlement.fromUser,
        toUser: settlement.toUser,
        amount: settlement.amount.toString(),
        txHash: settlement.txHash,
        status: status.status,
        blockchainStatus: status.blockchainStatus,
        blockHash: status.blockHash,
        group: settlement.group,
      },
    });
  } catch (error) {
    console.error('Check settlement status error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
