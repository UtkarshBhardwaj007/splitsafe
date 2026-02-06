import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { isGroupMember } from '@/services/group.service';
import { createExpense, getGroupExpenses } from '@/services/expense.service';

const createExpenseSchema = z.object({
  description: z
    .string()
    .min(1, 'Description is required')
    .max(200, 'Description must be at most 200 characters'),
  amount: z.string().min(1, 'Amount is required'),
  splits: z.array(
    z.object({
      userId: z.string(),
      amount: z.string(),
    })
  ).min(1, 'At least one split is required'),
});

// GET /api/groups/[id]/expenses - Get all expenses for a group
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

    // Get search query
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || undefined;

    const expenses = await getGroupExpenses(id, search);

    return NextResponse.json({
      success: true,
      expenses: expenses.map((expense) => ({
        id: expense.id,
        description: expense.description,
        amount: expense.amount.toString(),
        paidBy: expense.paidBy,
        status: expense.status,
        approvalDeadline: expense.approvalDeadline,
        createdAt: expense.createdAt,
        splits: expense.splits.map((s) => ({
          userId: s.userId,
          user: s.user,
          amount: s.amount.toString(),
          isPayer: s.isPayer,
        })),
        votes: expense.votes.map((v) => ({
          userId: v.userId,
          user: v.user,
          vote: v.vote,
        })),
        voteCount: expense.votes.length,
        approveCount: expense.votes.filter((v) => v.vote === 'APPROVE').length,
        rejectCount: expense.votes.filter((v) => v.vote === 'REJECT').length,
      })),
    });
  } catch (error) {
    console.error('Get expenses error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/groups/[id]/expenses - Create a new expense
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
    const validationResult = createExpenseSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: validationResult.error.errors[0].message,
        },
        { status: 400 }
      );
    }

    const { description, amount, splits } = validationResult.data;

    // Convert amounts to bigint
    const amountBigInt = BigInt(amount);
    const splitsBigInt = splits.map((s) => ({
      userId: s.userId,
      amount: BigInt(s.amount),
      isPayer: s.userId === payload.userId,
    }));

    try {
      const expense = await createExpense({
        groupId: id,
        description,
        amount: amountBigInt,
        paidById: payload.userId,
        splits: splitsBigInt,
      });

      return NextResponse.json({
        success: true,
        expense: {
          id: expense.id,
          description: expense.description,
          amount: expense.amount.toString(),
          paidBy: expense.paidBy,
          status: expense.status,
          approvalDeadline: expense.approvalDeadline,
          createdAt: expense.createdAt,
          splits: expense.splits.map((s) => ({
            userId: s.userId,
            user: s.user,
            amount: s.amount.toString(),
            isPayer: s.isPayer,
          })),
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'Split amounts must equal total amount') {
        return NextResponse.json(
          { success: false, error: error.message },
          { status: 400 }
        );
      }
      throw error;
    }
  } catch (error) {
    console.error('Create expense error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
