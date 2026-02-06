import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { isGroupMember } from '@/services/group.service';
import { createSettlement, executeSettlement } from '@/services/settlement.service';

const settleSchema = z.object({
  toUserId: z.string().min(1, 'Recipient user ID is required'),
  amount: z.string().min(1, 'Amount is required'),
  password: z.string().min(1, 'Password is required'),
});

// POST /api/groups/[id]/settle - Initiate a settlement
export async function POST(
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

    const body = await request.json();

    // Validate input
    const validationResult = settleSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: validationResult.error.errors[0].message,
        },
        { status: 400 }
      );
    }

    const { toUserId, amount, password } = validationResult.data;

    // Cannot settle with yourself
    if (toUserId === payload.userId) {
      return NextResponse.json(
        { success: false, error: 'Cannot settle with yourself' },
        { status: 400 }
      );
    }

    // Create settlement record
    const settlement = await createSettlement({
      groupId: id,
      fromUserId: payload.userId,
      toUserId,
      amount: BigInt(amount),
    });

    // Execute settlement on-chain
    const result = await executeSettlement(settlement.id, password);

    if (result.success) {
      return NextResponse.json({
        success: true,
        settlement: {
          id: settlement.id,
          fromUser: settlement.fromUser,
          toUser: settlement.toUser,
          amount: settlement.amount.toString(),
          txHash: result.txHash,
          status: 'CONFIRMED',
        },
      });
    } else {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Settle error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
