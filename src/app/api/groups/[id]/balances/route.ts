import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { isGroupMember } from '@/services/group.service';
import { getGroupDebts } from '@/services/debt-simplification';

// GET /api/groups/[id]/balances - Get simplified balances for a group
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

    // Verify user is a member
    const isMember = await isGroupMember(id, payload.userId);
    if (!isMember) {
      return NextResponse.json(
        { success: false, error: 'Not a member of this group' },
        { status: 403 }
      );
    }

    const { balances, simplifiedDebts } = await getGroupDebts(id);

    return NextResponse.json({
      success: true,
      balances: balances.map((b) => ({
        userId: b.userId,
        username: b.username,
        netBalance: b.netBalance.toString(),
      })),
      simplifiedDebts: simplifiedDebts.map((d) => ({
        fromUserId: d.fromUserId,
        fromUsername: d.fromUsername,
        toUserId: d.toUserId,
        toUsername: d.toUsername,
        amount: d.amount.toString(),
      })),
    });
  } catch (error) {
    console.error('Get balances error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
