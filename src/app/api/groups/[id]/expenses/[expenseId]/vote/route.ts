import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { isGroupMember } from '@/services/group.service';
import { voteOnExpense, getExpenseById } from '@/services/expense.service';
import { VoteType } from '@/types';

const voteSchema = z.object({
  vote: z.enum(['APPROVE', 'REJECT']),
});

// POST /api/groups/[id]/expenses/[expenseId]/vote - Vote on an expense
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; expenseId: string }> }
) {
  try {
    const payload = await getCurrentUser();

    if (!payload) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id, expenseId } = await params;

    // Verify user is a member
    const isMember = await isGroupMember(id, payload.userId);
    if (!isMember) {
      return NextResponse.json(
        { success: false, error: 'Not a member of this group' },
        { status: 403 }
      );
    }

    // Verify expense exists and belongs to this group
    const expense = await getExpenseById(expenseId);
    if (!expense || expense.groupId !== id) {
      return NextResponse.json(
        { success: false, error: 'Expense not found' },
        { status: 404 }
      );
    }

    const body = await request.json();

    // Validate input
    const validationResult = voteSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: validationResult.error.errors[0].message,
        },
        { status: 400 }
      );
    }

    const { vote } = validationResult.data;

    try {
      const result = await voteOnExpense(
        expenseId,
        payload.userId,
        vote as typeof VoteType.APPROVE | typeof VoteType.REJECT
      );

      return NextResponse.json({
        success: true,
        vote: {
          userId: result.vote.userId,
          vote: result.vote.vote,
          user: result.vote.user,
        },
        expenseStatus: result.expenseStatus,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Already voted on this expense') {
          return NextResponse.json(
            { success: false, error: error.message },
            { status: 400 }
          );
        }
        if (error.message === 'Expense is no longer pending') {
          return NextResponse.json(
            { success: false, error: error.message },
            { status: 400 }
          );
        }
      }
      throw error;
    }
  } catch (error) {
    console.error('Vote error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
