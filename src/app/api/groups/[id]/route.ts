import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { getGroupById, updateGroup, deleteGroup } from '@/services/group.service';

const updateGroupSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
});

// GET /api/groups/[id] - Get a single group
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
    const group = await getGroupById(id, payload.userId);

    if (!group) {
      return NextResponse.json(
        { success: false, error: 'Group not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      group: {
        id: group.id,
        name: group.name,
        description: group.description,
        createdAt: group.createdAt,
        createdById: group.createdById,
        createdBy: group.createdBy,
        members: group.members.map((m) => ({
          id: m.user.id,
          username: m.user.username,
          email: m.user.email,
          walletAddress: m.user.wallet?.address,
          joinedAt: m.joinedAt,
        })),
        expenses: group.expenses.map((e) => ({
          id: e.id,
          description: e.description,
          amount: e.amount.toString(),
          paidBy: e.paidBy,
          status: e.status,
          approvalDeadline: e.approvalDeadline,
          createdAt: e.createdAt,
          voteCount: e.votes.length,
          approveCount: e.votes.filter((v) => v.vote === 'APPROVE').length,
          rejectCount: e.votes.filter((v) => v.vote === 'REJECT').length,
        })),
      },
    });
  } catch (error) {
    console.error('Get group error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT /api/groups/[id] - Update a group
export async function PUT(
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
    const body = await request.json();

    // Validate input
    const validationResult = updateGroupSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: validationResult.error.errors[0].message,
        },
        { status: 400 }
      );
    }

    try {
      const group = await updateGroup(id, payload.userId, validationResult.data);

      return NextResponse.json({
        success: true,
        group: {
          id: group.id,
          name: group.name,
          description: group.description,
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'Group not found or not authorized') {
        return NextResponse.json(
          { success: false, error: error.message },
          { status: 403 }
        );
      }
      throw error;
    }
  } catch (error) {
    console.error('Update group error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/groups/[id] - Delete a group
export async function DELETE(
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

    try {
      await deleteGroup(id, payload.userId);

      return NextResponse.json({
        success: true,
        message: 'Group deleted successfully',
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'Group not found or not authorized') {
        return NextResponse.json(
          { success: false, error: error.message },
          { status: 403 }
        );
      }
      throw error;
    }
  } catch (error) {
    console.error('Delete group error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
