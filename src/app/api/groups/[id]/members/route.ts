import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { addMember, removeMember } from '@/services/group.service';
import { prisma } from '@/lib/db';

const addMemberSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
});

// POST /api/groups/[id]/members - Add a member to the group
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
    const body = await request.json();

    // Validate input
    const validationResult = addMemberSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: validationResult.error.errors[0].message,
        },
        { status: 400 }
      );
    }

    const { userId } = validationResult.data;

    // Verify the user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    try {
      const member = await addMember(
        { groupId: id, userId },
        payload.userId
      );

      return NextResponse.json({
        success: true,
        member: {
          id: member.user.id,
          username: member.user.username,
          email: member.user.email,
          joinedAt: member.joinedAt,
        },
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Not authorized to add members') {
          return NextResponse.json(
            { success: false, error: error.message },
            { status: 403 }
          );
        }
        if (error.message === 'User is already a member') {
          return NextResponse.json(
            { success: false, error: error.message },
            { status: 400 }
          );
        }
      }
      throw error;
    }
  } catch (error) {
    console.error('Add member error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/groups/[id]/members - Remove a member from the group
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
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }

    try {
      await removeMember(id, userId, payload.userId);

      return NextResponse.json({
        success: true,
        message: 'Member removed successfully',
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Not authorized to remove members') {
          return NextResponse.json(
            { success: false, error: error.message },
            { status: 403 }
          );
        }
        if (error.message === 'Cannot remove the group creator') {
          return NextResponse.json(
            { success: false, error: error.message },
            { status: 400 }
          );
        }
        if (error.message === 'Group not found') {
          return NextResponse.json(
            { success: false, error: error.message },
            { status: 404 }
          );
        }
      }
      throw error;
    }
  } catch (error) {
    console.error('Remove member error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
